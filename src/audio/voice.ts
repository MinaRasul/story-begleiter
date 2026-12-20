/**
 * Speaks one line. Order:
 *   1. pre-recorded file (ElevenLabs, multilingual v2) – instant
 *   2. signed live voice from the server (ElevenLabs, fast model, streamed)
 *   3. browser voice (speechSynthesis) as fallback
 * The mouth of the companion follows the audio level.
 */
import { PREVIEW } from "../config";
import { claudeApi } from "../platform/claude";
import { audioKey } from "../shared/audioKey";
import type { Book } from "../shared/types";
import { settings } from "../state/settings";
import { TIME_SCALE } from "../state/store";
import { ui } from "../state/ui";
import { audioContext, setBed, voiceOutput } from "./sound";

let serverVoice: boolean | null = null;
/** Ask the server once whether it can produce voices. */
export async function checkServer(): Promise<{ ai: boolean; voice: boolean }> {
  if (PREVIEW) {
    serverVoice = false;
    return { ai: false, voice: false };
  }
  try {
    const r = await fetch("/api/health");
    const j = (await r.json()) as { ai: boolean; voice: boolean };
    serverVoice = j.voice;
    return j;
  } catch {
    serverVoice = false;
    return { ai: false, voice: false };
  }
}

let current: { stop(): void } | null = null;
export function stopSpeaking() {
  current?.stop();
  current = null;
  try {
    speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

function playUrl(url: string, signal?: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = "auto";
    a.src = url;
    a.playbackRate = settings.get().voiceSpeed;
    let raf = 0;
    let done = false;
    let analyser: AnalyserNode | null = null;
    const ctx = audioContext();
    const out = voiceOutput();
    if (ctx && out) {
      try {
        const src = ctx.createMediaElementSource(a);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser).connect(out);
      } catch {
        analyser = null;
      }
    }
    const data = new Uint8Array(128);
    const tick = () => {
      if (analyser) {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += Math.abs(v - 128);
        ui.set({ level: Math.min(1, (sum / data.length) * 0.09) });
      } else {
        ui.set({ level: 0.3 + 0.4 * Math.abs(Math.sin(Date.now() / 90)) });
      }
      raf = requestAnimationFrame(tick);
    };
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      ui.set({ level: 0 });
      a.pause();
      a.removeAttribute("src");
      resolve(ok);
    };
    current = { stop: () => finish(true) };
    signal?.addEventListener("abort", () => finish(true));
    a.onended = () => finish(true);
    a.onerror = () => finish(false);
    a.play().then(
      () => (raf = requestAnimationFrame(tick)),
      () => finish(false),
    );
  });
}

let germanVoice: SpeechSynthesisVoice | null | undefined;
function pickGermanVoice(): SpeechSynthesisVoice | null {
  if (germanVoice !== undefined && germanVoice) return germanVoice;
  const voices = speechSynthesis.getVoices();
  germanVoice = voices.find((v) => v.lang === "de-DE" && /google|natural|anna|petra|helena|katja/i.test(v.name)) ?? voices.find((v) => v.lang?.startsWith("de")) ?? null;
  return germanVoice;
}

function browserSpeak(book: Book, speaker: string, text: string, signal?: AbortSignal): Promise<void> {
  // Automated read-throughs: simulate the time a voice needs.
  if (TIME_SCALE < 1 || typeof speechSynthesis === "undefined") {
    return new Promise((r) => {
      let n = 0;
      const t = setInterval(() => {
        ui.set({ level: n++ % 2 ? 0.2 : 0.7 });
      }, 90);
      setTimeout(() => {
        clearInterval(t);
        ui.set({ level: 0 });
        r();
      }, Math.min(3000, text.length * 60) * TIME_SCALE);
    });
  }
  return new Promise((resolve) => {
    const c = book.characters[speaker]?.voice.browser ?? { pitch: 1, rate: 1 };
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    const v = pickGermanVoice();
    if (v) u.voice = v;
    u.pitch = c.pitch;
    u.rate = c.rate * settings.get().voiceSpeed;
    let done = false;
    let pulse = 0;
    const flap = setInterval(() => ui.set({ level: pulse-- > 0 ? 0.7 : 0.25 + Math.random() * 0.3 }), 110);
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(flap);
      clearTimeout(guard);
      ui.set({ level: 0 });
      resolve();
    };
    // Some browsers never fire "end": never let the story hang.
    const guard = setTimeout(() => {
      speechSynthesis.cancel();
      finish();
    }, 2500 + (text.length * 110) / u.rate);
    u.onboundary = () => (pulse = 2);
    u.onend = finish;
    u.onerror = finish;
    current = { stop: () => (speechSynthesis.cancel(), finish()) };
    signal?.addEventListener("abort", () => (speechSynthesis.cancel(), finish()));
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

/**
 * Preview on claude.ai: a natural Claude voice for lines that have no recording (live answers).
 * Returns false if the platform voice cannot speak now, so the caller can fall back.
 */
async function claudeSpeak(book: Book, speaker: string, text: string, signal?: AbortSignal): Promise<boolean> {
  const t = claudeApi.tts;
  if (!t || signal?.aborted) return false;
  const voice = book.characters[speaker]?.voice.claude ?? "buttery";
  let speaking = false;
  const off = t.onState(({ state }) => (speaking = state === "speaking"));
  const flap = setInterval(() => ui.set({ level: speaking ? 0.2 + Math.random() * 0.6 : 0 }), 110);
  const stop = () => void t.stop().catch(() => undefined);
  current = { stop };
  signal?.addEventListener("abort", stop);
  try {
    await t.speak([{ text, voice, language: "de", rate: settings.get().voiceSpeed }]);
    return true;
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === "stopped") return true; // interrupted or stopped on purpose
    if (code === "not_granted" || code === "unavailable") {
      // The viewer switched reading aloud off: respect that, the text stays on screen.
      claudeApi.tts = null;
      return code === "not_granted";
    }
    return false;
  } finally {
    off();
    clearInterval(flap);
    signal?.removeEventListener("abort", stop);
    ui.set({ level: 0 });
  }
}

async function signedUrl(bookId: string, speaker: string, text: string): Promise<string | null> {
  if (!serverVoice) return null;
  try {
    const r = await fetch("/api/sign", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bookId, speaker, text }) });
    const j = (await r.json()) as { url: string | null };
    return j.url;
  } catch {
    return null;
  }
}

export interface SpeakOptions {
  /** Signed live-voice link that came with an AI answer. */
  audioUrl?: string | null;
  signal?: AbortSignal;
  /** Keep the face as it is afterwards (e.g. sleepy at the end). */
  keepFace?: boolean;
}

/** Speak a line in a character's voice. Never throws. */
export async function speak(book: Book, speaker: string, text: string, opts: SpeakOptions = {}): Promise<void> {
  if (opts.signal?.aborted) return;
  ui.set({ face: "talking", speaker, caption: text });
  setBed("speaking");
  try {
    const recorded = book.audio[audioKey(speaker, text)];
    let ok = false;
    if (TIME_SCALE < 1) {
      ok = false; // tests: never play real audio
    } else if (recorded) {
      ok = await playUrl(recorded, opts.signal);
    }
    if (!ok && PREVIEW && TIME_SCALE === 1) ok = await claudeSpeak(book, speaker, text, opts.signal);
    if (!ok && !PREVIEW && TIME_SCALE === 1) {
      const url = opts.audioUrl ?? (await signedUrl(book.id, speaker, text));
      if (url) ok = await playUrl(url, opts.signal);
    }
    if (!ok && !opts.signal?.aborted) await browserSpeak(book, speaker, text, opts.signal);
  } finally {
    current = null;
    setBed("idle");
    if (!opts.keepFace) ui.set({ face: "idle", level: 0 });
  }
}

/** Prepare the browser voice list (loads asynchronously in Chrome). */
export function warmUpVoices() {
  try {
    speechSynthesis?.getVoices();
    speechSynthesis?.addEventListener?.("voiceschanged", () => (germanVoice = undefined));
  } catch {
    /* no speech synthesis */
  }
}
