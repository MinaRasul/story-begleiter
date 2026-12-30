/**
 * Listening with the browser's speech recognition (de-DE), hands-free after the first tap.
 * No audio is stored; only the text is used. Typing only if the browser cannot listen.
 */
import { maskText } from "../../src/shared/safety/words";
import { backgroundMode, sfx, stopSpeaking, TEST } from "./audio";
import { ui } from "./store";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SR: any = typeof window !== "undefined" ? (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition : undefined;
/**
 * Where the parents' consent is stored on the device. The version is part of the key:
 * when the consent text changes, raise it, and every device asks again.
 */
export const CONSENT_KEY = "sb.reels.einwilligung.v2";

/** Parents said no to the microphone on the consent screen: the child types (or a parent types) instead. */
const noMic = () => {
  try {
    return localStorage.getItem(CONSENT_KEY) === "ohne-mikro";
  } catch {
    return false;
  }
};
export const canListen = () => !!SR && !TEST && !noMic();

export interface ListenOpts {
  /** Silence after the last word that ends the turn. */
  endMs: number;
  /** No word at all within this time = silence. */
  startMs: number;
  /** Called with everything heard so far; return true to end now. */
  onText?: (t: string) => boolean | void;
  signal?: AbortSignal;
}
export interface Heard {
  text: string;
  silent: boolean;
}

// test hook: the e2e script answers for the child
const queue: string[] = [];
let typedResolve: ((t: string) => void) | null = null;
let typedRetry: (() => void) | null = null;
export function submitTyped(t: string) {
  typedResolve?.(t);
}
/** The microphone was blocked: a tap on "Mikrofon" asks again (a tap is needed on iPhone and iPad). */
export function retryMic() {
  if (!SR) return;
  ui.set({ typed: false, micBlocked: false });
  void requestMic();
  typedRetry?.();
}
export const hasSpeech = () => !!SR;
/** Android Chrome repeats words with continuous=true, so it listens in short rounds there. */
const ANDROID = typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
if (TEST) (window as any).__kind = (t: string) => queue.push(t);

export async function requestMic() {
  if (!canListen()) {
    ui.set({ typed: !TEST });
    return;
  }
  try {
    const s = await navigator.mediaDevices?.getUserMedia({ audio: true });
    s?.getTracks().forEach((t) => t.stop());
  } catch {
    /* Safari asks inside the recognition itself */
  }
}

export async function listen(o: ListenOpts): Promise<Heard> {
  if (o.signal?.aborted) return { text: "", silent: true };
  stopSpeaking();
  await sfx("chime");
  ui.set({ listening: true, transcript: "", face: "listening" });
  backgroundMode("listen"); // background sounds are silent while the child speaks
  const end = (text: string): Heard => {
    ui.set({ listening: false, face: "idle" });
    backgroundMode("idle");
    if (text) void sfx("twinkle");
    return { text, silent: !text };
  };

  if (TEST) {
    await new Promise((r) => setTimeout(r, 60));
    const t = queue.shift() ?? "";
    if (t) {
      ui.set({ transcript: maskText(t) });
      o.onText?.(t);
    }
    return end(t === "(still)" ? "" : t);
  }

  if (!canListen() || ui.get().typed) {
    if (!TEST) ui.set({ typed: true });
    return new Promise((resolve) => {
      const timer = setTimeout(() => fin(""), o.startMs * 3);
      const fin = (t: string) => {
        clearTimeout(timer);
        typedResolve = null;
        typedRetry = null;
        resolve(end(t.trim().slice(0, 300)));
      };
      typedRetry = () => {
        clearTimeout(timer);
        typedResolve = null;
        typedRetry = null;
        void listen(o).then(resolve);
      };
      typedResolve = (t) => {
        ui.set({ transcript: maskText(t) });
        o.onText?.(t);
        fin(t);
      };
      o.signal?.addEventListener("abort", () => fin(""));
    });
  }

  return new Promise((resolve) => {
    /** Text of earlier recognition rounds (the browser may restart several times in one turn). */
    let committed = "";
    /** Text of the current round, rebuilt from all its results each time (no double words). */
    let round = "";
    let done = false;
    let heard = false;
    let errors = 0;
    let rec: any;
    let silence: ReturnType<typeof setTimeout> | undefined;
    const all = () => `${committed} ${round}`.replace(/\s+/g, " ").trim();
    const fin = () => {
      if (done) return;
      done = true;
      clearTimeout(silence);
      clearTimeout(startT);
      clearTimeout(maxT);
      try {
        rec?.abort();
      } catch {
        /* ignore */
      }
      resolve(end(all()));
    };
    const startT = setTimeout(() => !heard && fin(), o.startMs);
    const maxT = setTimeout(fin, 40_000);
    o.signal?.addEventListener("abort", fin);
    const start = () => {
      if (done) return;
      rec = new SR();
      rec.lang = "de-DE";
      rec.continuous = !ANDROID;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (ev: any) => {
        let t = "";
        for (let i = 0; i < ev.results.length; i++) t += ` ${ev.results[i][0].transcript}`;
        round = t;
        errors = 0;
        const text = all();
        if (!text) return;
        heard = true;
        ui.set({ transcript: maskText(text) });
        if (o.onText?.(text)) return fin();
        clearTimeout(silence);
        silence = setTimeout(fin, o.endMs);
      };
      // Browsers stop on their own after a pause: keep what was heard and listen again
      // until our own timers end the turn.
      rec.onend = () => {
        committed = all();
        round = "";
        if (!done) setTimeout(start, errors ? 400 * errors : 120);
      };
      rec.onerror = (e: any) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
          // Microphone blocked: type for now, with a button to allow the microphone again.
          done = true;
          clearTimeout(startT);
          clearTimeout(maxT);
          ui.set({ typed: true, micBlocked: true });
          void listen(o).then(resolve);
          return;
        }
        // network and other errors: try again a few times, then end the turn quietly
        if (++errors > 3) fin();
      };
      try {
        rec.start();
      } catch {
        if (++errors > 3) fin();
        else setTimeout(start, 300);
      }
    };
    start();
  });
}
