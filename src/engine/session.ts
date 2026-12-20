/**
 * The story engine: runs one reading session in one of the three age modes.
 * Strictly turn-based: it never listens while audio plays.
 */
import { handleChild } from "../../server/pipeline";
import { PREVIEW } from "../config";
import { playSfx } from "../audio/sound";
import { speak, stopSpeaking } from "../audio/voice";
import type { ChatRequest, ChatResponse, HistoryEntry } from "../shared/api";
import { displayWords, isChildQuestion, isContinueIntent, isDecline, lineWords, readProgress } from "../shared/conversation";
import { maskText } from "../shared/safety/words";
import { readTogether, type Book, type Mode, type Page, type ScriptLine, type SoundId } from "../shared/types";
import { SessionLog, type PageEnd } from "../state/log";
import { settings } from "../state/settings";
import { wait } from "../state/store";
import { ui } from "../state/ui";
import { listen } from "../speech/recognition";

type Line = Extract<ScriptLine, { kind: "line" }>;

/** If the server cannot be reached, the same safety rules run here and a pre-written line is used. */
const offlineDeps = {
  moderate: async () => null,
  generate: async () => {
    throw new Error("offline");
  },
  judge: async () => null,
  sign: () => null,
};

export class StoryEngine {
  readonly log: SessionLog;
  private ctrl = new AbortController();
  private history: HistoryEntry[] = [];
  private curseCount = 0;
  private resumeResolver: (() => void) | null = null;
  private praiseIndex = 0;

  constructor(
    readonly book: Book,
    readonly mode: Mode,
    readonly childName: string | undefined,
    private readonly onEnd: () => void,
  ) {
    this.log = new SessionLog(book.id, book.title, mode, childName);
  }

  get signal() {
    return this.ctrl.signal;
  }

  stop() {
    this.ctrl.abort();
    stopSpeaking();
    this.resumeResolver?.();
    this.log.finish();
  }

  /** Parent tapped "Weiter" on the calm safety screen. */
  resume() {
    ui.set({ paused: false });
    this.log.add({ page: ui.get().pageIndex, kind: "info", text: "Geschichte nach der Pause fortgesetzt" });
    this.resumeResolver?.();
  }

  async run() {
    try {
      await this.say(this.book.narrator, this.book.companion.welcome[this.mode]);
      for (let i = 0; i < this.book.pages.length; i++) {
        this.check();
        await this.page(i);
      }
      await this.ending();
      this.log.finish();
      this.onEnd();
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        console.error(e);
        this.log.add({ page: ui.get().pageIndex, kind: "info", text: "Technischer Fehler – Sitzung beendet" });
        this.log.finish();
      }
    }
  }

  // ------------------------------------------------------------------ building blocks

  private check() {
    if (this.ctrl.signal.aborted) throw new DOMException("abgebrochen", "AbortError");
  }

  private async sounds(ids: SoundId[] | undefined) {
    for (const id of ids ?? []) await playSfx(id);
  }

  /** Speak and log a fixed line. */
  private async say(speaker: string, text: string, opts: { audioUrl?: string | null; sounds?: SoundId[]; keepFace?: boolean } = {}) {
    this.check();
    await this.sounds(opts.sounds);
    this.log.add({ page: ui.get().pageIndex, kind: "begleiter", speaker: this.book.characters[speaker]?.name ?? speaker, text });
    this.history.push({ page: ui.get().pageIndex, who: "begleiter", speaker, text });
    await speak(this.book, speaker, text, { audioUrl: opts.audioUrl, signal: this.ctrl.signal, keepFace: opts.keepFace });
    this.check();
  }

  private async turnTo(i: number) {
    ui.set({ readLine: null, scriptIndex: -1, transcript: "", caption: "" });
    if (i > 0) {
      ui.set({ turning: 1 });
      void playSfx("pageTurn");
      await wait(700, this.ctrl.signal);
      ui.set({ pageIndex: i });
      await wait(500, this.ctrl.signal);
      ui.set({ turning: 0 });
    } else ui.set({ pageIndex: 0 });
  }

  private async page(i: number) {
    const page = this.book.pages[i];
    await this.turnTo(i);
    this.log.pageStart(i);
    await this.sounds(page.sounds.enter);
    let ended: PageEnd;
    if (this.mode === "bilderbuch") {
      await this.narrate(page);
      ended = await this.conversation(page, i);
    } else if (this.mode === "lesen") {
      await this.narrate(page);
      await this.readTogetherStep(page, i);
      ended = await this.conversation(page, i);
    } else {
      ended = await this.theater(page, i);
    }
    this.log.pageEnd(i, ended);
  }

  private async narrate(page: Page) {
    for (const seg of page.narration) await this.say(seg.speaker, seg.text, { sounds: seg.soundsBefore });
    await this.sounds(page.sounds.afterNarration);
  }

  // ------------------------------------------------------------------ open conversation (section 5)

  private async conversation(page: Page, i: number): Promise<PageEnd> {
    const s = settings.get();
    let questions = 1;
    let exchanges = 0;
    let askedContinue = false;
    await this.say(this.book.narrator, page.question);

    for (;;) {
      this.check();
      const r = await listen({ endSilenceMs: s.conversationEndSilenceMs, startTimeoutMs: s.continueSilenceMs, signal: this.ctrl.signal });
      this.check();
      if (!r.text) {
        if (askedContinue) return "Stille";
        askedContinue = true;
        await this.say(this.book.narrator, this.book.companion.askContinue);
        continue;
      }
      void playSfx("twinkle");
      if (isContinueIntent(r.text, askedContinue)) {
        this.logChild(i, r.text);
        ui.set({ face: "happy" });
        await wait(500, this.ctrl.signal);
        return "Kind";
      }
      if (askedContinue && isDecline(r.text)) askedContinue = false;

      exchanges++;
      const res = await this.chat(page, i, "conversation", r.text, questions, exchanges);
      if (res.askedQuestion) questions++;
      if (res.pause) {
        await this.safetyPause(i);
        return "Pause";
      }
      if (exchanges >= s.maxExchangesPerPage) {
        await this.say(this.book.narrator, this.book.companion.softCap);
        return "Obergrenze";
      }
      if (res.fertig && !askedContinue) {
        askedContinue = true;
        await this.say(this.book.narrator, this.book.companion.askContinue);
      }
    }
  }

  private logChild(page: number, raw: string, reading?: { line: string; accuracy: number; helps: number }) {
    const shown = maskText(raw);
    this.log.add({ page, kind: "kind", text: shown, question: !reading && isChildQuestion(raw), reading });
    this.history.push({ page, who: "kind", text: shown });
  }

  /** Child's words → server safety pipeline → AI → checks → spoken answer. */
  private async chat(page: Page, i: number, kind: "conversation" | "improv", text: string, questions: number, exchanges: number, improvIndex?: number) {
    const s = settings.get();
    ui.set({ face: "thinking" });
    const req: ChatRequest = {
      bookId: this.book.id,
      mode: this.mode,
      pageIndex: i,
      kind,
      improvIndex,
      childText: text.slice(0, 600),
      childName: this.childName,
      history: this.history.slice(-300),
      questionsAskedOnPage: questions,
      exchangeOnPage: exchanges,
      curseCount: this.curseCount,
      settings: { maxQuestionsPerPage: s.maxQuestionsPerPage, maxExchangesPerPage: s.maxExchangesPerPage },
    };
    let res: ChatResponse;
    try {
      if (PREVIEW) throw new Error("Vorschau ohne Server");
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 15_000);
      this.ctrl.signal.addEventListener("abort", () => ctl.abort());
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req), signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error(String(r.status));
      res = (await r.json()) as ChatResponse;
    } catch {
      this.check();
      res = await handleChild(this.book, req, offlineDeps);
      res.notes.push(PREVIEW ? "Vorschau ohne KI – vorgeschriebener Satz" : "Server nicht erreichbar – Antwort im Browser geprüft");
    }
    this.check();

    // Log the child's words only after the safety layer masked them; nothing unmasked is ever stored.
    ui.set({ transcript: res.childDisplay });
    this.log.add({ page: i, kind: "kind", text: res.childDisplay, question: isChildQuestion(text) });
    this.history.push({ page: i, who: "kind", text: res.childDisplay });
    if (res.flags.some((f) => f.type === "schimpfwort")) this.curseCount++;
    for (const f of res.flags) this.log.flag(i, f.type, f.detail);
    for (const n of res.notes) this.log.add({ page: i, kind: "info", text: n });

    if (res.source === "ki") ui.set({ face: "happy" });
    await wait(250, this.ctrl.signal);
    await this.say(res.speaker, res.antwort, { audioUrl: res.audioUrl });
    return res;
  }

  private async safetyPause(i: number) {
    this.log.add({ page: i, kind: "info", text: "Geschichte pausiert – Hinweis für Erwachsene angezeigt" });
    ui.set({ paused: true, face: "idle" });
    await new Promise<void>((r) => (this.resumeResolver = r));
    this.resumeResolver = null;
    this.check();
  }

  // ------------------------------------------------------------------ reading support (section 6)

  /** The child reads a line aloud. Never skipped silently. Returns accuracy 0–1 (own words only). */
  private async readLine(line: string, i: number): Promise<number> {
    const s = settings.get();
    const total = lineWords(line).length;
    const shown = displayWords(line);
    let heard = "";
    let helped: boolean[] = shown.map(() => false);
    let helps = 0;
    let best = readProgress(line, "");
    const update = (text: string) => {
      const p = readProgress(line, text);
      ui.set({ readLine: { text: line, matched: p.matched, helped } });
      return p;
    };
    update("");

    for (;;) {
      this.check();
      const before = best.matched.filter(Boolean).length;
      const r = await listen({
        endSilenceMs: s.readingWordGapMs,
        startTimeoutMs: s.readingHelpSilenceMs,
        maxMs: 40_000,
        signal: this.ctrl.signal,
        onProgress: (t) => {
          const p = update(`${heard} ${t}`);
          if (p.matched[p.matched.length - 1] || p.ratio === 1) return true; // reached the end of the line
          return ratioWithHelp(p.matched, helped) >= s.readingThreshold ? "kurz" : undefined;
        },
      });
      this.check();
      if (r.text) heard = `${heard} ${r.text}`;
      best = update(heard);
      const own = best.matched.filter(Boolean).length / total;
      const withHelp = ratioWithHelp(best.matched, helped);

      const saidWeiter = !!r.text && isContinueIntent(r.text) && !/weiter/i.test(line);
      // Only counts as read when the child actually spoke in this turn: help alone never finishes a line.
      if ((r.text && withHelp >= s.readingThreshold) || saidWeiter) {
        if (r.text) void playSfx("twinkle");
        ui.set({ face: "happy" });
        this.logChild(i, heard.trim() || "(weiter)", { line, accuracy: own, helps });
        if (helps > 0) await this.say(this.book.narrator, this.nextPraise());
        else await wait(600, this.ctrl.signal);
        return own;
      }

      const progressed = best.matched.filter(Boolean).length > before;
      if (r.text && progressed && helps === 0 && r.reason === "speech") {
        // The child is reading, just slowly: listen on without help.
        continue;
      }

      helps++;
      this.log.add({ page: i, kind: "info", text: "Hilfe beim Lesen gegeben" });
      const from = Math.max(best.nextIndex, firstUnhelped(best.matched, helped));
      if (helps === 1 && from < shown.length) {
        const left = shown.length - from;
        const chunk = shown.slice(from, from + Math.max(1, Math.min(left > 5 ? 4 : 3, left - 1)));
        for (let k = from; k < from + chunk.length; k++) helped[k] = true;
        helped = [...helped];
        update(heard);
        await this.say(this.book.narrator, this.book.companion.helpPrefix);
        await this.say(this.book.narrator, stripQuotes(chunk.join(" ")));
        continue;
      }
      // Second help: read the rest together, then praise.
      const rest = shown.slice(from);
      helped = helped.map((h, k) => h || k >= from);
      update(heard);
      await this.say(this.book.narrator, this.book.companion.readRest);
      if (rest.length) await this.say(this.book.narrator, stripQuotes(rest.join(" ")));
      this.logChild(i, heard.trim() || "(gemeinsam gelesen)", { line, accuracy: own, helps });
      ui.set({ face: "happy" });
      await this.say(this.book.narrator, this.nextPraise());
      return own;
    }
  }

  private nextPraise() {
    const p = this.book.companion.praise;
    return p[this.praiseIndex++ % p.length];
  }

  private async readTogetherStep(page: Page, i: number) {
    const rt = readTogether(this.book, page);
    if (!rt) return;
    await this.say(this.book.narrator, i === 0 ? this.book.companion.readFirst : this.book.companion.readNext);
    await this.readLine(rt.childLine, i);
    ui.set({ readLine: null });
    await this.say(rt.answer.speaker, rt.answer.text);
  }

  // ------------------------------------------------------------------ theatre

  private async theater(page: Page, i: number): Promise<PageEnd> {
    if (i === 0) await this.say(this.book.narrator, this.book.companion.theaterStart);
    await this.say(this.book.narrator, page.bridge);
    let ended: PageEnd = "Skript";
    for (let k = 0; k < page.script.length; k++) {
      this.check();
      const l = page.script[k];
      ui.set({ scriptIndex: k });
      if (l.kind === "line") {
        if (l.speaker === this.book.childRole) {
          ui.set({ speaker: l.speaker });
          await this.sounds(l.soundsBefore);
          await this.readLine(l.text, i);
          ui.set({ readLine: null });
          this.history.push({ page: i, who: "kind", speaker: l.speaker, text: l.text });
        } else {
          await this.say(l.speaker, l.text, { sounds: (l as Line).soundsBefore });
        }
      } else {
        const r = await this.improv(page, i, k, l);
        if (r === "Pause") return "Pause";
      }
    }
    ui.set({ scriptIndex: -1, speaker: null });
    // After the scene a short moment for the child's own words, then on.
    await this.sounds(page.sounds.afterNarration);
    return ended;
  }

  private async improv(page: Page, i: number, k: number, l: Extract<ScriptLine, { kind: "improv" }>): Promise<PageEnd | void> {
    const s = settings.get();
    await this.say(this.book.narrator, this.book.companion.improvIntro);
    await this.say(this.book.narrator, l.prompt);
    ui.set({ speaker: this.book.childRole });
    const r = await listen({ endSilenceMs: s.conversationEndSilenceMs, startTimeoutMs: s.readingHelpSilenceMs * 1.5, signal: this.ctrl.signal });
    this.check();
    if (!r.text) {
      await this.say(this.book.narrator, this.book.companion.softCap);
      return;
    }
    void playSfx("twinkle");
    const res = await this.chat(page, i, "improv", r.text, 2, 1, k);
    if (res.pause) {
      await this.safetyPause(i);
      return "Pause";
    }
  }

  private async ending() {
    ui.set({ readLine: null, scriptIndex: -1, speaker: null });
    await playSfx("celebrate");
    ui.set({ face: "happy" });
    await this.say(this.book.narrator, this.book.companion.ending, { keepFace: true });
    if (this.book.bedtime) {
      ui.set({ face: "sleepy" });
      await this.say(this.book.narrator, this.book.companion.goodbye, { keepFace: true });
      ui.set({ face: "sleepy" });
    }
    await wait(1200, this.ctrl.signal);
  }
}

function ratioWithHelp(matched: boolean[], helped: boolean[]): number {
  // matched is per normalised word; helped per displayed word. They line up for book lines (same split).
  const n = matched.length;
  let c = 0;
  for (let k = 0; k < n; k++) if (matched[k] || helped[k]) c++;
  return n ? c / n : 1;
}

function firstUnhelped(matched: boolean[], helped: boolean[]): number {
  for (let k = 0; k < matched.length; k++) if (!matched[k] && !helped[k]) return k;
  return matched.length;
}

const stripQuotes = (t: string) => t.replace(/[„“”"]/g, "");
