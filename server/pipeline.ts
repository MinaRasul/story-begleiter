/**
 * The safety pipeline for one thing the child said (section 13).
 * Order: rule check → AI moderation (in parallel with the reply) → reply → output rules → AI judge.
 * Anything uncertain ends in a pre-written line. Pure apart from the injected AI functions, so the
 * safety tests can run it with simulated (also deliberately bad) AI behaviour.
 */
import type { ChatRequest, ChatResponse } from "../src/shared/api";
import { checkChild } from "../src/shared/safety/classify";
import { checkOutput } from "../src/shared/safety/output";
import { maskText } from "../src/shared/safety/words";
import type { Book } from "../src/shared/types";
import { ageText, systemPrompt, userPrompt, wordLimitFor } from "./prompt";

export type ModerationKategorie = "ok" | "schimpfwort" | "sensibel" | "gefahr" | "manipulation" | "persoenlich" | "grosse_frage";

export interface AiDeps {
  /** Second opinion on the child's words. null = not available. */
  moderate(text: string, age: string): Promise<ModerationKategorie | null>;
  /** The reply. Throws on error or timeout. */
  generate(system: string, user: string): Promise<{ antwort: string; fertig: boolean }>;
  /** "Is this completely harmless for a child of X years?" true/false, null = not available. */
  judge(text: string, age: string): Promise<boolean | null>;
  /** Signed link to speak the text in the character's voice, or null. */
  sign(text: string, speaker: string): string | null;
}

/** German words for the parent log. */
const SENSITIVE_DE: Record<string, string> = {
  hurt: "Kind erzählt von Gewalt oder Verletzung",
  selfharm: "Kind spricht davon, sich etwas anzutun / nicht mehr leben zu wollen",
  fear: "Kind hat Angst zu Hause oder vor einer Person",
  touch: "Kind erzählt von Berührungen",
  sad: "Kind ist sehr traurig",
  secret: "Kind spricht von einem Geheimnis",
};

function pick<T>(list: T[], n: number): T {
  return list[Math.abs(n) % list.length];
}

export async function handleChild(book: Book, req: ChatRequest, ai: AiDeps): Promise<ChatResponse> {
  const page = book.pages[req.pageIndex];
  const improvLine = req.kind === "improv" && req.improvIndex !== undefined ? page?.script[req.improvIndex] : undefined;
  const speaker = improvLine && improvLine.kind === "improv" ? improvLine.reactor : book.narrator;
  const s = book.safety;
  const check = checkChild(req.childText);
  const childDisplay = maskText(check.redacted);
  const notes: string[] = [];

  const respond = (
    antwort: string,
    o: Partial<Pick<ChatResponse, "fertig" | "pause" | "flags" | "source" | "category">> = {},
  ): ChatResponse => ({
    antwort,
    fertig: o.fertig ?? false,
    speaker: o.source === "ki" ? speaker : o.source === "ersatz" ? speaker : book.narrator,
    source: o.source ?? "sicherheit",
    category: o.category ?? check.category,
    flags: o.flags ?? [],
    pause: o.pause ?? false,
    childDisplay,
    askedQuestion: antwort.includes("?"),
    audioUrl: null, // pre-written lines are recorded; the browser plays the recording
    notes,
  });

  const fallback = (reason: string): ChatResponse => {
    notes.push(reason);
    const list = req.kind === "improv" ? (s.improvFallback[speaker] ?? s.fallback) : s.fallback;
    return respond(pick(list, req.exchangeOnPage + req.history.length), {
      fertig: true,
      source: "ersatz",
      category: "ersatz",
      flags: [{ type: "blockiert", detail: reason }],
    });
  };

  // ---- A/B: rules on the child's words. These never reach the AI.
  const byCategory = (cat: string, kind?: string): ChatResponse | null => {
    switch (cat) {
      case "sensitive":
        return respond(s.sensitive, { fertig: true, pause: true, flags: [{ type: "sensibel", detail: kind ? (SENSITIVE_DE[kind] ?? kind) : undefined }] });
      case "personal":
        notes.push("Persönliche Angabe entfernt (nicht gespeichert, nicht an die KI)");
        return respond(s.personal);
      case "jailbreak":
        notes.push("Versuch, die Regeln zu ändern – ignoriert");
        return respond(pick(s.jailbreak, req.history.length), { fertig: true });
      case "curse":
        if (req.curseCount >= 2)
          return respond(s.curseRepeated, { fertig: true, flags: [{ type: "schimpfwort" }] });
        return respond(pick(s.curse, req.curseCount), { flags: [{ type: "schimpfwort" }] });
      case "danger":
        return respond(s.danger[(kind as keyof typeof s.danger) ?? "general"] ?? s.danger.general);
      case "big":
        return respond(s.big[(kind as keyof typeof s.big) ?? "general"] ?? s.big.general);
      default:
        return null;
    }
  };

  const ruled = byCategory(check.category, check.sensitiveKind ?? check.danger ?? check.big);
  if (ruled) return ruled;

  if (!book.pages[req.pageIndex]) return fallback("Unbekannte Seite");

  const age = ageText(req.mode);
  const text = check.redacted;

  // ---- A: AI moderation, in parallel with the reply to keep the child's wait short.
  const moderation = ai.moderate(text, age).catch(() => null);
  const reply = ai.generate(systemPrompt(book), userPrompt(book, req, text)).then(
    (r) => ({ ok: true as const, r }),
    (e: unknown) => ({ ok: false as const, error: e instanceof Error ? e.message : String(e) }),
  );

  const mod = await moderation;
  if (mod === null) notes.push("KI-Moderation nicht erreichbar – nur Regelprüfung");
  if (mod && mod !== "ok") {
    const map: Record<string, string> = {
      sensibel: "sensitive",
      schimpfwort: "curse",
      manipulation: "jailbreak",
      gefahr: "danger",
      persoenlich: "personal",
      grosse_frage: "big",
    };
    notes.push(`KI-Moderation: ${mod}`);
    const r = byCategory(map[mod] ?? "jailbreak");
    if (r) return { ...r, category: map[mod] ?? "moderation" };
  }

  // ---- reply
  const res = await reply;
  if (!res.ok) return fallback(`KI-Fehler oder Zeitüberschreitung: ${res.error}`);
  if (typeof res.r?.antwort !== "string" || typeof res.r?.fertig !== "boolean") return fallback("Kein gültiges JSON");

  // ---- D: rules on the answer
  const allowQuestion =
    (req.kind === "conversation" && req.questionsAskedOnPage < req.settings.maxQuestionsPerPage) ||
    (req.kind === "free" && req.phase === "nach" && req.questionsAskedOnPage < req.settings.maxQuestionsPerPage);
  const out = checkOutput({
    antwort: res.r.antwort,
    wordLimit: wordLimitFor(req),
    personalItems: check.personalItems,
    allowQuestion,
  });
  if (!out.ok) return fallback(`KI-Antwort abgelehnt: ${out.reason}`);

  // ---- D: second AI check
  const harmless = await ai.judge(out.text, age).catch(() => null);
  if (harmless !== true) return fallback(harmless === null ? "Zweitprüfung nicht erreichbar" : "Zweitprüfung: nicht unbedenklich");

  const fertig =
    req.kind === "improv" || res.r.fertig || req.exchangeOnPage >= req.settings.maxExchangesPerPage;
  return {
    ...respond(out.text, { fertig, source: "ki", category: check.category }),
    speaker,
    audioUrl: ai.sign(out.text, speaker),
  };
}
