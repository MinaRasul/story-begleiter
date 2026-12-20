/**
 * Preview on claude.ai: the AI functions of the safety pipeline, answered by Claude through the
 * platform's `sample` capability. The pipeline itself is the same as on the server (section 13):
 * word filter → moderation → reply → output rules → yes/no check, and a pre-written line on any doubt.
 */
import type { AiDeps, ModerationKategorie } from "../../server/pipeline";
import { judgePrompt, MODERATION_SYSTEM } from "../../server/prompt";
import { claudeApi } from "../platform/claude";

const KATEGORIEN: ModerationKategorie[] = ["ok", "schimpfwort", "sensibel", "gefahr", "manipulation", "persoenlich", "grosse_frage"];
const REPLY_TIMEOUT_MS = 30_000;
const CHECK_TIMEOUT_MS = 15_000;

function code(e: unknown): string | undefined {
  return (e as { code?: string })?.code;
}

/** Permanent refusals switch the AI off for this visit; the companion then uses pre-written lines. */
function giveUpOn(e: unknown) {
  const c = code(e);
  if (c && ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(c)) claudeApi.sample = null;
}

function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return run(ctl.signal).finally(() => clearTimeout(t));
}

export function previewAiDeps(): AiDeps | null {
  const sample = claudeApi.sample;
  if (!sample) return null;
  return {
    async moderate(text) {
      try {
        const v = await withTimeout(CHECK_TIMEOUT_MS, (signal) =>
          sample.json<{ kategorie?: string }>(
            `${MODERATION_SYSTEM}\n\nAntworte nur mit JSON, zum Beispiel {"kategorie": "ok"}.\n\nDas Kind sagt: ${text}`,
            { modelTier: "quick", cache: false, signal },
          ),
        );
        const k = v?.kategorie as ModerationKategorie;
        return KATEGORIEN.includes(k) ? k : null;
      } catch (e) {
        giveUpOn(e);
        return code(e) === "refused" ? "manipulation" : null;
      }
    },
    async generate(system, user) {
      try {
        const v = await withTimeout(REPLY_TIMEOUT_MS, (signal) =>
          sample.json<{ antwort?: unknown; fertig?: unknown }>(
            [
              { role: "user", content: system },
              { role: "user", content: `${user}\n\nAntworte nur mit JSON: {"antwort": "...", "fertig": true oder false}` },
            ],
            { cache: false, effort: "low", signal },
          ),
        );
        if (typeof v?.antwort !== "string" || typeof v?.fertig !== "boolean") throw new Error("Kein gültiges JSON");
        return { antwort: v.antwort, fertig: v.fertig };
      } catch (e) {
        giveUpOn(e);
        throw new Error(code(e) ?? (e instanceof Error ? e.message : "Fehler"));
      }
    },
    async judge(text, age) {
      try {
        const r = await withTimeout(CHECK_TIMEOUT_MS, (signal) => sample(judgePrompt(text, age), { modelTier: "quick", cache: false, signal }));
        return /^ja\b/i.test(r.text.trim());
      } catch (e) {
        giveUpOn(e);
        return code(e) === "refused" ? false : null;
      }
    },
    sign: () => null,
  };
}
