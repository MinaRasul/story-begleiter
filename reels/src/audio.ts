/**
 * Voices and small sounds.
 * Recorded ElevenLabs files first (natural voices). Lines that are not recorded yet use the best
 * German voice of the browser. Never plays while the microphone listens.
 */
import { lineKey } from "./key";
import recorded from "./recorded.json";
import type { Speaker } from "./stories";
import { ui } from "./store";

const have = new Set<string>(recorded as string[]);
/** Slightly faster than normal: lively, not sleepy. */
const RATE: Record<Speaker, number> = { erzaehlerin: 1.1, fenna: 1.05, olli: 1, mond: 1, igel: 1.05, schnecke: 1 };
/** Browser voice pitch per role (only for the fallback). */
const PITCH: Record<Speaker, number> = { erzaehlerin: 1.05, fenna: 1.35, olli: 0.8, mond: 1.1, igel: 1.2, schnecke: 1.15 };

let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
const el = typeof Audio !== "undefined" ? new Audio() : null;
let current: (() => void) | null = null;
export const TEST = typeof location !== "undefined" && new URLSearchParams(location.search).has("test");

/** Must run inside the first tap: unlocks audio on iOS and Android. */
export function unlock() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    if (el && !analyser) {
      el.crossOrigin = "anonymous";
      const src = ctx.createMediaElementSource(el);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      analyser.connect(ctx.destination);
    }
    if (el) {
      el.src = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4LjI5LjEwMAAAAAAAAAAAAAAA//tQwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjU0AAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYoRBqpAAAAAAD/+xDEAAPAAAGkAAAAIAAANIAAAARMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
      void el.play().catch(() => undefined);
    }
    // iOS needs one utterance inside a tap before speechSynthesis works later
    if ("speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(""));
  } catch {
    /* audio stays off, the app still works silently */
  }
}

let raf = 0;
function meter() {
  if (!analyser) return;
  const buf = new Uint8Array(analyser.frequencyBinCount);
  const tick = () => {
    analyser!.getByteFrequencyData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i];
    ui.set({ level: Math.min(1, s / buf.length / 90) });
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

export function stopSpeaking() {
  current?.();
  current = null;
}

export function isRecorded(speaker: Speaker, text: string) {
  return have.has(lineKey(speaker, text));
}

const warmed = new Set<string>();
/** Loads the recordings ahead of time, so lines follow each other without a pause. */
export function prefetch(lines: [Speaker, string][]) {
  if (TEST) return;
  for (const [sp, t] of lines) {
    const k = lineKey(sp, t);
    if (!have.has(k) || warmed.has(k)) continue;
    warmed.add(k);
    void fetch(`audio/${k}.mp3`).catch(() => warmed.delete(k));
  }
}

/** Speaks one line. Resolves when finished or stopped. */
export function say(speaker: Speaker, text: string, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.resolve();
  ui.set({ face: "talking", speaking: speaker, sayingText: text });
  log("Begleiter", `${speaker === "erzaehlerin" ? "" : `[${speaker}] `}${text}`);
  const done = (resolve: () => void) => () => {
    cancelAnimationFrame(raf);
    ui.set({ face: "idle", level: 0, speaking: null, sayingText: null });
    current = null;
    resolve();
  };
  if (TEST) {
    return new Promise((resolve) => {
      const fin = done(resolve);
      const t = setTimeout(fin, 30 + text.length * 2);
      current = () => (clearTimeout(t), fin());
      signal?.addEventListener("abort", () => current?.());
    });
  }
  const key = lineKey(speaker, text);
  if (have.has(key) && el) {
    return new Promise((resolve) => {
      const fin = done(resolve);
      el.onended = fin;
      el.onerror = () => {
        el.onerror = null;
        browserVoice(speaker, text, signal).then(fin);
      };
      el.src = `audio/${key}.mp3`;
      el.playbackRate = RATE[speaker];
      el.preservesPitch = true;
      void ctx?.resume();
      el.play().then(meter, () => el.onerror?.(new Event("error")));
      current = () => {
        el.pause();
        fin();
      };
      signal?.addEventListener("abort", () => current?.());
    });
  }
  return browserVoice(speaker, text, signal).then(() => ui.set({ face: "idle", level: 0, speaking: null, sayingText: null }));
}

function bestGermanVoice(): SpeechSynthesisVoice | undefined {
  const vs = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("de"));
  const score = (v: SpeechSynthesisVoice) =>
    (/natural|neural|premium|enhanced|online/i.test(v.name) ? 10 : 0) +
    (/google/i.test(v.name) ? 6 : 0) +
    (/katja|amala|seraphina|anna|helena|petra|marlene|vicki/i.test(v.name) ? 3 : 0);
  return vs.sort((a, b) => score(b) - score(a))[0];
}

function browserVoice(speaker: Speaker, text: string, signal?: AbortSignal): Promise<void> {
  if (!("speechSynthesis" in window)) return new Promise((r) => setTimeout(r, 600 + text.length * 45));
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    const v = bestGermanVoice();
    if (v) u.voice = v;
    u.rate = RATE[speaker];
    u.pitch = PITCH[speaker];
    let fake = 0;
    const tick = setInterval(() => ui.set({ level: 0.3 + 0.5 * Math.abs(Math.sin((fake += 0.7))) }), 110);
    const fin = () => {
      clearInterval(tick);
      clearTimeout(guard);
      current = null;
      resolve();
    };
    u.onend = fin;
    u.onerror = fin;
    // some browsers never fire onend
    const guard = setTimeout(fin, 2500 + text.length * 120);
    current = () => {
      speechSynthesis.cancel();
      fin();
    };
    signal?.addEventListener("abort", () => current?.());
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

/** Soft synthesized sounds: chime before listening, twinkle when the child is done, swoosh between stories. */
export function sfx(kind: "chime" | "twinkle" | "swoosh" | "party") {
  if (!ctx || TEST) return Promise.resolve();
  const notes: Record<typeof kind, number[]> = {
    chime: [880, 1320],
    twinkle: [1568, 2093, 2637],
    swoosh: [392, 523],
    party: [523, 659, 784, 1047],
  };
  const t0 = ctx.currentTime;
  notes[kind].forEach((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = "sine";
    o.frequency.value = f;
    const s = t0 + i * 0.09;
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(0.08, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
    o.connect(g).connect(ctx!.destination);
    o.start(s);
    o.stop(s + 0.55);
  });
  return new Promise<void>((r) => setTimeout(r, 120 + notes[kind].length * 90));
}

// ------------------------------------------------------------------ session log (device only)

export interface LogEntry {
  t: number;
  who: string;
  text: string;
}
const LOG_KEY = "sb.reels.log";
export function log(who: string, text: string) {
  try {
    const all: LogEntry[] = JSON.parse(localStorage.getItem(LOG_KEY) ?? "[]");
    all.push({ t: Date.now(), who, text });
    localStorage.setItem(LOG_KEY, JSON.stringify(all.slice(-2000)));
  } catch {
    /* private mode: no log */
  }
}
export function readLog(): LogEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) ?? "[]");
  } catch {
    return [];
  }
}
export function clearLog() {
  localStorage.removeItem(LOG_KEY);
}
