/**
 * The story engine: runs one reading session in one of the three age modes.
 * Turn-based: it never listens while audio plays. The child can still talk at any moment: a tap on
 * the companion stops the voice, the child speaks, the companion answers and then goes on.
 * Before the story the two chat freely; after the story they can chat on until the child says goodbye.
 */
import { handleChild } from "../../server/pipeline";
import { PREVIEW } from "../config";
import { previewAiDeps } from "./previewAi";
import { playSfx } from "../audio/sound";
import { speak, stopSpeaking } from "../audio/voice";
import type { ChatRequest, ChatResponse, HistoryEntry } from "../shared/api";
import { displayWords, isChildQuestion, isContinueIntent, isDecline, isGoodbye, isStartStoryIntent, lineWords, readProgress } from "../shared/conversation";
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
  /** Chatting before the story, reading, or chatting after it. */
  private phase: "vor" | "story" | "nach" = "vor";
  /** The child tapped the companion to say something. */
  private interruptWanted = false;
  /** The line being spoken right now; aborted when the child interrupts. */
  private utter: AbortController | null = null;
  private handlingInterrupt = false;
  /** Answers since the companion last said it is thinking (so it does not say it every time). */
  private chatsSinceFiller = 4;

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

  /**
   * The child wants to say something now (tap on the companion or the talk button).
   * Stops the voice at once; the engine listens next and then carries on where it was.
   */
  requestInterrupt() {
    if (this.ctrl.signal.aborted || ui.get().paused) return;
    this.interruptWanted = true;
    this.utter?.abort();
    stopSpeaking();
  }

  /** Page number for the history the AI sees: -1 before the story, pages.length after it. */
  private histPage() {
    return this.phase === "vor" ? -1 : this.phase === "nach" ? this.book.pages.length : ui.get().pageIndex;
  }

  /** Parent tapped "Weiter" on the calm safety screen. */
  resume() {
    ui.set({ paused: false });
    this.log.add({ page: ui.get().pageIndex, kind: "info", text: "Geschichte nach der Pause fortgesetzt" });
    this.resumeResolver?.();
  }

  async run() {
    try {
      await this.freeChat("vor");
      this.phase = "story";
      await this.say(this.book.narrator, this.book.companion.welcome[this.mode]);
      for (let i = 0; i < this.book.pages.length; i++) {
        this.check();
        await this.page(i);
      }
      await this.ending();
      this.phase = "nach";
      await this.freeChat("nach");
      await this.farewell();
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

  /**
   * Speak and log a line. If the child interrupts, the voice stops, the child is heard and answered,
   * and a story line (repeat: true) is then spoken again from its start.
   */
  private async say(
    speaker: string,
    text: string,
    opts: { audioUrl?: string | null; sounds?: SoundId[]; keepFace?: boolean; repeat?: boolean } = {},
  ) {
    this.check();
    await this.takeInterrupt();
    await this.sounds(opts.sounds);
    this.log.add({ page: ui.get().pageIndex, kind: "begleiter", speaker: this.book.characters[speaker]?.name ?? speaker, text });
    this.history.push({ page: this.histPage(), who: "begleiter", speaker, text });
    for (;;) {
      const utter = new AbortController();
      const onAbort = () => utter.abort();
      this.ctrl.signal.addEventListener("abort", onAbort);
      this.utter = utter;
      await speak(this.book, speaker, text, { audioUrl: opts.audioUrl, signal: utter.signal, keepFace: opts.keepFace });
      this.ctrl.signal.removeEventListener("abort", onAbort);
      this.utter = null;
      this.check();
      if (!this.interruptWanted) return;
      await this.takeInterrupt();
      if (!opts.repeat) return;
    }
  }

  /** If the child asked to speak: listen, answer through the safety pipeline, then go on. */
  private async takeInterrupt() {
    if (!this.interruptWanted || this.handlingInterrupt) return;
    this.interruptWanted = false;
    this.handlingInterrupt = true;
    try {
      const i = Math.min(ui.get().pageIndex, this.book.pages.length - 1);
      this.log.add({ page: i, kind: "info", text: "Kind hat unterbrochen, um etwas zu sagen" });
      const s = settings.get();
      const r = await listen({ endSilenceMs: s.conversationEndSilenceMs, startTimeoutMs: s.readingHelpSilenceMs, signal: this.ctrl.signal });
      this.check();
      if (!r.text) return;
      void playSfx("twinkle");
      if (this.phase === "story" && isContinueIntent(r.text)) {
        this.logChild(i, r.text);
        return;
      }
      const res = await this.chat(this.book.pages[i], i, "free", r.text, 2, 1, undefined, this.phase === "story" ? "unterbrechung" : this.phase);
      if (res.pause) {
        await this.safetyPause(i);
        return;
      }
      if (this.phase === "story") await this.say(this.book.narrator, this.book.companion.resume);
    } finally {
      this.handlingInterrupt = false;
    }
  }

  // ------------------------------------------------------------------ free chat before and after the story

  private async freeChat(phase: "vor" | "nach") {
    const s = settings.get();
    const i = phase === "vor" ? 0 : this.book.pages.length - 1;
    const c = this.book.companion;
    await this.say(this.book.narrator, phase === "vor" ? c.chatWelcome : c.afterEnd);
    let invited = false;
    let silences = 0;
    let questions = 1;
    for (let exchanges = 0; ; ) {
      this.check();
      const r = await listen({ endSilenceMs: s.conversationEndSilenceMs, startTimeoutMs: s.continueSilenceMs * 1.5, signal: this.ctrl.signal });
      this.check();
      if (!r.text) {
        silences++;
        if (phase === "nach") return;
        if (!invited) {
          invited = true;
          await this.say(this.book.narrator, c.chatInvite);
          continue;
        }
        return; // still quiet after the invitation: the story begins
      }
      silences = 0;
      void playSfx("twinkle");
      if (phase === "vor" && isStartStoryIntent(r.text, invited)) {
        this.logChild(-1, r.text);
        ui.set({ face: "happy" });
        await wait(400, this.ctrl.signal);
        return;
      }
      if (phase === "nach" && isGoodbye(r.text)) {
        this.logChild(i, r.text);
        return;
      }
      exchanges++;
      // Before the story the welcome is the only question; after it at most one follow-up question.
      const res = await this.chat(this.book.pages[i], i, "free", r.text, phase === "vor" ? 1 : questions, exchanges, undefined, phase);
      if (res.askedQuestion) questions++;
      if (res.pause) {
        await this.safetyPause(i);
        if (phase === "nach") return;
        continue;
      }
      if (res.fertig && res.source === "ki") return; // the AI heard that the child wants the story / is done
      if (exchanges >= s.maxExchangesPerPage) {
        if (phase === "nach") return;
        if (!invited) {
          invited = true;
          await this.say(this.book.narrator, c.chatInvite);
        } else return;
      } else if (phase === "vor" && exchanges >= 2 && !invited) {
        invited = true;
        await this.say(this.book.narrator, c.chatInvite);
      }
    }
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
    for (const seg of page.narration) await this.say(seg.speaker, seg.text, { sounds: seg.soundsBefore, repeat: true });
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
    this.log.add({ page: Math.max(0, page), kind: "kind", text: shown, question: !reading && isChildQuestion(raw), reading });
    this.history.push({ page: this.histPage(), who: "kind", text: shown });
  }

  /** Child's words → server safety pipeline → AI → checks → spoken answer. */
  private async chat(
    page: Page,
    i: number,
    kind: ChatRequest["kind"],
    text: string,
    questions: number,
    exchanges: number,
    improvIndex?: number,
    phase?: ChatRequest["phase"],
  ) {
    const s = settings.get();
    ui.set({ face: "thinking" });
    const req: ChatRequest = {
      bookId: this.book.id,
      mode: this.mode,
      pageIndex: i,
      kind,
      phase,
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
    // A child should not sit in silence: after a moment the companion says it is thinking.
    let filler: Promise<void> | null = null;
    const fillerDue = this.chatsSinceFiller >= 4;
    this.chatsSinceFiller++;
    const fillerTimer = setTimeout(() => {
      if (!fillerDue) return; // otherwise the thinking face alone shows it
      this.chatsSinceFiller = 0;
      const t = this.book.companion.thinking;
      filler = speak(this.book, this.book.narrator, t[this.history.length % t.length], { signal: this.ctrl.signal, keepFace: true }).then(() => {
        ui.set({ face: "thinking" });
      });
    }, 7000);
    try {
      res = PREVIEW ? await this.askPreview(req) : await this.askServer(req);
    } finally {
      clearTimeout(fillerTimer);
    }
    if (filler) await filler;
    this.check();

    // Log the child's words only after the safety layer masked them; nothing unmasked is ever stored.
    ui.set({ transcript: res.childDisplay });
    this.log.add({ page: i, kind: "kind", text: res.childDisplay, question: isChildQuestion(text) });
    this.history.push({ page: this.histPage(), who: "kind", text: res.childDisplay });
    if (res.flags.some((f) => f.type === "schimpfwort")) this.curseCount++;
    for (const f of res.flags) this.log.flag(i, f.type, f.detail);
    for (const n of res.notes) this.log.add({ page: i, kind: "info", text: n });

    if (res.source === "ki") ui.set({ face: "happy" });
    await wait(250, this.ctrl.signal);
    await this.say(res.speaker, res.antwort, { audioUrl: res.audioUrl });
    return res;
  }

  /** Full app: the server runs the safety pipeline; if it is unreachable, the same rules run here. */
  private async askServer(req: ChatRequest): Promise<ChatResponse> {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 15_000);
      this.ctrl.signal.addEventListener("abort", () => ctl.abort());
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req), signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as ChatResponse;
    } catch {
      this.check();
      const res = await handleChild(this.book, req, offlineDeps);
      res.notes.push("Server nicht erreichbar – Antwort im Browser geprüft");
      return res;
    }
  }

  /** Preview on claude.ai: the same pipeline in the browser, with Claude through the platform. */
  private async askPreview(req: ChatRequest): Promise<ChatResponse> {
    const deps = previewAiDeps();
    const res = await handleChild(this.book, req, deps ?? offlineDeps);
    res.notes.push(deps ? "Vorschau: Antwort von Claude (claude.ai), Sicherheitsprüfung im Browser" : "Vorschau ohne KI – vorgeschriebener Satz");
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
          // Ends only at the last word; otherwise the full pause between words applies, so slow readers are never cut off.
          if (p.matched[p.matched.length - 1] || p.ratio === 1) return true;
          return undefined;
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
      // The child asked something instead of reading: answer it, then the line waits again (no help counted).
      if (r.text && !progressed && isChildQuestion(r.text) && lineWords(r.text).length >= 2) {
        heard = heard.replace(r.text, "");
        const res = await this.chat(this.book.pages[i], i, "free", r.text, 2, 1, undefined, "unterbrechung");
        if (res.pause) await this.safetyPause(i);
        update(heard);
        continue;
      }
      if (r.text && progressed && r.reason === "speech") {
        // The child is reading, just slowly: listen on without help, as long as new words come.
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
    await this.say(rt.answer.speaker, rt.answer.text, { repeat: true });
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
          await this.say(l.speaker, l.text, { sounds: (l as Line).soundsBefore, repeat: true });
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
    await wait(600, this.ctrl.signal);
  }

  /** Last words after the chat: sleepy good night for a bedtime story, else a cheerful goodbye. */
  private async farewell() {
    ui.set({ readLine: null, transcript: "" });
    if (this.book.bedtime) {
      ui.set({ face: "sleepy" });
      await this.say(this.book.narrator, this.book.companion.goodbye, { keepFace: true });
      ui.set({ face: "sleepy" });
    } else {
      ui.set({ face: "happy" });
      await this.say(this.book.narrator, this.book.companion.farewell, { keepFace: true });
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
