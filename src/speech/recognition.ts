/**
 * Speech recognition with the browser's Web Speech API (de-DE).
 * The audio stays in the browser's speech service; the app only gets text and stores no audio.
 * Hands-free: the story engine calls listen() whenever it is the child's turn.
 */
import { setBed, playSfx } from "../audio/sound";
import { PREVIEW } from "../config";
import { claudeApi } from "../platform/claude";
import { maskText } from "../shared/safety/words";
import { settings } from "../state/settings";
import { TIME_SCALE } from "../state/store";
import { ui } from "../state/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
type SR = any;
const SRClass: (new () => SR) | undefined =
  typeof window !== "undefined" ? ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition) : undefined;

/** Can the app hear the child right now? Full app: Web Speech API. Preview: claude.ai dictation. */
export function hasRecognition(): boolean {
  return PREVIEW ? !!claudeApi.dictation : !!SRClass;
}
/** Preview dictation needs a tap for every turn (the platform requires a click to open the mic). */
export function needsTapToTalk(): boolean {
  return PREVIEW && !!claudeApi.dictation;
}

export interface ListenOptions {
  /** Silence after the last word that ends the turn. */
  endSilenceMs: number;
  /** No speech at all within this time = silence. */
  startTimeoutMs: number;
  /** Hard limit for one turn. */
  maxMs?: number;
  /**
   * Called with everything heard so far. Return true to stop now (line finished), or "kurz" when
   * enough was read: then a shorter pause (2.5 s) ends the turn, so the child is never cut off mid-line.
   */
  onProgress?: (textSoFar: string) => boolean | "kurz" | void;
  signal?: AbortSignal;
}

export interface ListenResult {
  text: string;
  reason: "speech" | "silence" | "aborted";
}

// --------------------------------------------------------------- typed fallback and mic button

let typedResolver: ((text: string) => void) | null = null;
export function submitTyped(text: string) {
  typedResolver?.(text);
}
let tapResolver: (() => void) | null = null;
let dictationStart: Promise<void> | null = null;

/**
 * Must run directly inside the click handler: opens the claude.ai dictation (preview).
 * Does nothing in the full app.
 */
export function startDictationFromTap() {
  const d = claudeApi.dictation;
  if (!d || d.active()) return;
  dictationStart = d.start({ language: "de" }).catch((e: { code?: string }) => {
    if (e?.code === "not_granted" || e?.code === "unavailable") {
      ui.set({ micDenied: e.code === "not_granted", typed: true });
      if (e.code === "unavailable") claudeApi.dictation = null;
    }
    throw e;
  });
}

/** The big mic button was tapped. */
export function micTapped() {
  startDictationFromTap();
  tapResolver?.();
}

function waitTap(timeoutMs: number, signal?: AbortSignal): Promise<boolean> {
  ui.set({ needTap: true });
  return new Promise((resolve) => {
    const t = setTimeout(() => finish(false), timeoutMs * TIME_SCALE);
    const finish = (v: boolean) => {
      clearTimeout(t);
      tapResolver = null;
      ui.set({ needTap: false });
      resolve(v);
    };
    tapResolver = () => finish(true);
    signal?.addEventListener("abort", () => finish(false));
  });
}

function listenTyped(o: ListenOptions): Promise<ListenResult> {
  ui.set({ listening: true, transcript: "", face: "listening" });
  setBed("listening");
  return new Promise((resolve) => {
    // Typing takes longer than speaking: wait three times as long before counting it as silence.
    const t = setTimeout(() => finish({ text: "", reason: "silence" }), o.startTimeoutMs * 3 * TIME_SCALE);
    const finish = (r: ListenResult) => {
      clearTimeout(t);
      typedResolver = null;
      ui.set({ listening: false, face: "idle" });
      setBed("idle");
      resolve(r);
    };
    typedResolver = (text) => {
      const clean = text.trim().slice(0, 300);
      ui.set({ transcript: maskText(clean) });
      o.onProgress?.(clean);
      finish(clean ? { text: clean, reason: "speech" } : { text: "", reason: "silence" });
    };
    o.signal?.addEventListener("abort", () => finish({ text: "", reason: "aborted" }));
  });
}

// --------------------------------------------------------------- speech

/** Ask for the microphone once, right after the first tap. */
export async function requestMic(): Promise<boolean> {
  if (PREVIEW) {
    // claude.ai asks for the microphone itself at the first tap on "Sprechen".
    ui.set({ typed: !claudeApi.dictation });
    return !!claudeApi.dictation;
  }
  if (!hasRecognition()) {
    ui.set({ typed: true });
    return false;
  }
  try {
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true });
    stream?.getTracks().forEach((t) => t.stop()); // we only needed the permission; no audio is kept
    return true;
  } catch {
    // Safari / some Androids ask inside the recognition itself – try anyway
    return true;
  }
}

export async function listen(o: ListenOptions): Promise<ListenResult> {
  if (o.signal?.aborted) return { text: "", reason: "aborted" };
  if (!hasRecognition() || ui.get().typed) return listenTyped(o);
  if (needsTapToTalk()) return listenDictation(o);
  if (!settings.get().autoListen) {
    const tapped = await waitTap(o.startTimeoutMs, o.signal);
    if (!tapped) return { text: "", reason: o.signal?.aborted ? "aborted" : "silence" };
  }
  setBed("listening");
  await playSfx("chime");
  if (o.signal?.aborted) return { text: "", reason: "aborted" };
  ui.set({ listening: true, transcript: "", face: "listening" });

  return new Promise<ListenResult>((resolve) => {
    let finalText = "";
    let interim = "";
    let heardAny = false;
    let done = false;
    let rec: SR | null = null;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;
    let shortEnd = false;
    const started = Date.now();

    const all = () => `${finalText} ${interim}`.replace(/\s+/g, " ").trim();
    const finish = (reason: ListenResult["reason"]) => {
      if (done) return;
      done = true;
      clearTimeout(silenceTimer);
      clearTimeout(startTimer);
      clearTimeout(maxTimer);
      try {
        rec?.abort();
      } catch {
        /* ignore */
      }
      const text = all();
      ui.set({ listening: false, face: "idle" });
      setBed("idle");
      resolve({ text, reason: text ? "speech" : reason === "aborted" ? "aborted" : "silence" });
    };
    const armSilence = () => {
      clearTimeout(silenceTimer);
      const ms = shortEnd ? Math.min(o.endSilenceMs, 2500) : o.endSilenceMs;
      silenceTimer = setTimeout(() => finish("speech"), ms * TIME_SCALE);
    };
    const startTimer = setTimeout(() => {
      if (!heardAny) finish("silence");
    }, o.startTimeoutMs * TIME_SCALE);
    const maxTimer = setTimeout(() => finish("speech"), (o.maxMs ?? 45_000) * TIME_SCALE);
    o.signal?.addEventListener("abort", () => finish("aborted"));

    const start = () => {
      if (done) return;
      rec = new SRClass!();
      rec.lang = "de-DE";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (ev: any) => {
        interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) finalText += " " + r[0].transcript;
          else interim += " " + r[0].transcript;
        }
        const text = all();
        if (!text) return;
        heardAny = true;
        ui.set({ transcript: maskText(text) });
        const p = o.onProgress?.(text);
        if (p === true) return finish("speech");
        if (p === "kurz") shortEnd = true;
        armSilence();
      };
      rec.onerror = (ev: any) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          ui.set({ micDenied: true, typed: true });
          finish("silence");
        }
        // "no-speech", "network", "aborted": onend restarts or the timers end the turn
      };
      rec.onend = () => {
        // Chrome stops after a pause: keep listening until our own timers decide.
        if (!done && Date.now() - started < (o.maxMs ?? 45_000) * TIME_SCALE) setTimeout(start, 50);
      };
      try {
        rec.start();
      } catch {
        setTimeout(start, 200);
      }
    };
    start();
  });
}

// --------------------------------------------------------------- preview: claude.ai dictation

async function listenDictation(o: ListenOptions): Promise<ListenResult> {
  const d = claudeApi.dictation!;
  if (!d.active()) {
    // The child taps "Sprechen" (or the companion). Waiting longer than for hands-free speech.
    const tapped = await waitTap(o.startTimeoutMs * 2, o.signal);
    if (!tapped) return { text: "", reason: o.signal?.aborted ? "aborted" : "silence" };
  }
  try {
    await dictationStart;
  } catch {
    dictationStart = null;
    if (ui.get().typed) return listenTyped(o);
    return { text: "", reason: "silence" };
  }
  dictationStart = null;
  setBed("listening");
  ui.set({ listening: true, transcript: "", face: "listening" });

  return new Promise<ListenResult>((resolve) => {
    let finalText = "";
    let partial = "";
    let heardAny = false;
    let done = false;
    let shortEnd = false;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;
    const all = () => `${finalText} ${partial}`.replace(/\s+/g, " ").trim();
    const unsubs: (() => void)[] = [];
    const finish = async (reason: ListenResult["reason"]) => {
      if (done) return;
      done = true;
      clearTimeout(silenceTimer);
      clearTimeout(startTimer);
      clearTimeout(maxTimer);
      // Wait briefly for the last words, then close the microphone before anyone speaks.
      await Promise.race([d.stop().catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]);
      unsubs.forEach((u) => u());
      const text = all();
      ui.set({ listening: false, face: "idle" });
      setBed("idle");
      resolve({ text, reason: text ? "speech" : reason === "aborted" ? "aborted" : "silence" });
    };
    const armSilence = () => {
      clearTimeout(silenceTimer);
      const ms = shortEnd ? Math.min(o.endSilenceMs, 2500) : o.endSilenceMs;
      silenceTimer = setTimeout(() => void finish("speech"), ms * TIME_SCALE);
    };
    const onText = () => {
      const text = all();
      if (!text) return;
      heardAny = true;
      ui.set({ transcript: maskText(text) });
      const p = o.onProgress?.(text);
      if (p === true) return void finish("speech");
      if (p === "kurz") shortEnd = true;
      armSilence();
    };
    unsubs.push(
      d.onPartial(({ text }) => {
        partial = text;
        onText();
      }),
      d.onFinal(({ text }) => {
        finalText += text;
        partial = "";
        onText();
      }),
      d.onState(({ state, reason }) => {
        if (state !== "idle" || done) return;
        if (reason === "not_granted") ui.set({ micDenied: true, typed: true });
        void finish(reason === "stopped" ? "speech" : "silence");
      }),
    );
    const startTimer = setTimeout(() => {
      if (!heardAny) void finish("silence");
    }, Math.max(o.startTimeoutMs, 10_000) * TIME_SCALE);
    const maxTimer = setTimeout(() => void finish("speech"), (o.maxMs ?? 45_000) * TIME_SCALE);
    o.signal?.addEventListener("abort", () => void finish("aborted"));
  });
}
