/**
 * Listening with the browser's speech recognition (de-DE), hands-free after the first tap.
 * No audio is stored; only the text is used. Typing only if the browser cannot listen.
 */
import { maskText } from "../../src/shared/safety/words";
import { sfx, stopSpeaking, TEST } from "./audio";
import { ui } from "./store";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SR: any = typeof window !== "undefined" ? (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition : undefined;
export const canListen = () => !!SR && !TEST;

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
export function submitTyped(t: string) {
  typedResolve?.(t);
}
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
  const end = (text: string): Heard => {
    ui.set({ listening: false, face: "idle" });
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
        resolve(end(t.trim().slice(0, 300)));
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
    let final = "";
    let interim = "";
    let done = false;
    let heard = false;
    let rec: any;
    let silence: ReturnType<typeof setTimeout> | undefined;
    const all = () => `${final} ${interim}`.replace(/\s+/g, " ").trim();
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
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev: any) => {
        interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) final += ` ${r[0].transcript}`;
          else interim += ` ${r[0].transcript}`;
        }
        heard = true;
        const t = all();
        ui.set({ transcript: maskText(t) });
        if (o.onText?.(t)) return fin();
        clearTimeout(silence);
        silence = setTimeout(fin, o.endMs);
      };
      // Some browsers stop on their own after a short pause: restart until our own timers end the turn.
      rec.onend = () => !done && setTimeout(start, 150);
      rec.onerror = (e: any) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
          // No microphone here: switch to typing for this and all later turns.
          done = true;
          clearTimeout(startT);
          clearTimeout(maxT);
          ui.set({ typed: true });
          void listen(o).then(resolve);
        }
      };
      try {
        rec.start();
      } catch {
        setTimeout(start, 300);
      }
    };
    start();
  });
}
