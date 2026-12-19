/**
 * Background ambience + lullaby and all sound effects, with Web Audio.
 * Every sound has a gentle synthesised version, so the app works even when no audio files exist.
 * Recorded effect files (ElevenLabs) are used when present.
 * The background ducks while a voice speaks and is fully muted while the microphone listens.
 */
import { settings, soundPrefs } from "../state/settings";
import type { SoundId } from "../shared/types";
import { TIME_SCALE } from "../state/store";

let ctx: AudioContext | null = null;
let master: GainNode;
let bedGain: GainNode;
let sfxGain: GainNode;
let voiceGain: GainNode;
let started = false;
let bedState: "idle" | "speaking" | "listening" = "idle";
const files: Partial<Record<SoundId, string>> = {};
const buffers = new Map<string, AudioBuffer | null>();

export function audioContext(): AudioContext | null {
  return ctx;
}
export function voiceOutput(): GainNode | null {
  return ctx ? voiceGain : null;
}

/** Must be called from a tap (browsers only allow sound after a user gesture). */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
    bedGain = ctx.createGain();
    bedGain.gain.value = 0;
    bedGain.connect(master);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.7;
    sfxGain.connect(master);
    voiceGain = ctx.createGain();
    voiceGain.connect(master);
    soundPrefs.subscribe(applyBed);
    settings.subscribe(applyBed);
  }
  void ctx.resume();
}

export function registerSounds(map: Partial<Record<SoundId, string>>) {
  Object.assign(files, map);
}

function bedTarget(): number {
  if (!soundPrefs.get().music || !started) return 0;
  const vol = settings.get().musicVolume * 0.5;
  return bedState === "listening" ? 0 : bedState === "speaking" ? vol * 0.3 : vol;
}

function applyBed() {
  if (!ctx) return;
  const now = ctx.currentTime;
  bedGain.gain.cancelScheduledValues(now);
  bedGain.gain.setTargetAtTime(bedTarget(), now, bedState === "listening" ? 0.05 : 0.4);
}

/** idle = normal, speaking = ducked, listening = silent. */
export function setBed(state: typeof bedState) {
  bedState = state;
  applyBed();
}

// ---------------------------------------------------------------- background (synthesised)

function noiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
  const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    // brown-ish noise: soft, like a breeze
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.5;
  }
  return b;
}

// An original, simple music-box lullaby (C major, 3/4).
const LULLABY: [number, number][] = [
  [67, 1], [64, 1], [67, 1], [72, 2], [71, 1], [69, 1], [67, 1], [64, 1], [62, 2], [0, 1],
  [65, 1], [62, 1], [65, 1], [71, 2], [69, 1], [67, 1], [65, 1], [64, 1], [60, 2], [0, 4],
];
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function musicBoxNote(c: AudioContext, out: AudioNode, freq: number, at: number, vol = 0.12) {
  for (const [mult, v] of [[1, 1], [2, 0.25], [4.2, 0.06]] as const) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol * v, at + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.8);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 1.9);
  }
}

function startBackground() {
  if (!ctx || started) return;
  started = true;
  const c = ctx;
  // breeze
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 6);
  src.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 500;
  const breeze = c.createGain();
  breeze.gain.value = 0.25;
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 0.15;
  lfo.connect(lfoGain).connect(breeze.gain);
  src.connect(lp).connect(breeze).connect(bedGain);
  src.start();
  lfo.start();

  // crickets and lullaby, scheduled ahead
  let nextCricket = c.currentTime + 1;
  let nextNote = c.currentTime + 2;
  let step = 0;
  const box = c.createGain();
  box.gain.value = 0.55;
  box.connect(bedGain);
  setInterval(() => {
    const horizon = c.currentTime + 1.5;
    while (nextCricket < horizon) {
      chirp(c, bedGain, nextCricket, 0.018);
      nextCricket += 0.9 + Math.random() * 1.6;
    }
    while (nextNote < horizon) {
      const [n, beats] = LULLABY[step % LULLABY.length];
      if (n) musicBoxNote(c, box, midi(n), nextNote, 0.09);
      nextNote += beats * 0.62;
      step++;
    }
  }, 400);
  applyBed();
}

export function startAmbience() {
  startBackground();
  applyBed();
}

function chirp(c: AudioContext, out: AudioNode, at: number, vol: number) {
  for (let k = 0; k < 3; k++) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = 4300 + Math.random() * 300;
    const t = at + k * 0.07;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.linearRampToValueAtTime(0, t + 0.045);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.06);
  }
}

// ---------------------------------------------------------------- effects

function noiseBurst(c: AudioContext, out: AudioNode, at: number, dur: number, type: BiquadFilterType, f0: number, f1: number, vol: number) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, Math.max(0.2, dur));
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(f0, at);
  f.frequency.exponentialRampToValueAtTime(f1, at + dur);
  f.Q.value = 1.2;
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + dur * 0.25);
  g.gain.linearRampToValueAtTime(0, at + dur);
  src.connect(f).connect(g).connect(out);
  src.start(at);
  src.stop(at + dur + 0.05);
}

function tone(c: AudioContext, out: AudioNode, at: number, f0: number, f1: number, dur: number, vol: number, type: OscillatorType = "sine") {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.05);
}

/** Synthesised version of each effect. Returns its length in seconds. */
function synth(id: SoundId): number {
  const c = ctx!;
  const t = c.currentTime + 0.02;
  const out = sfxGain;
  switch (id) {
    case "pageTurn":
      noiseBurst(c, out, t, 0.45, "bandpass", 1800, 5000, 0.35);
      noiseBurst(c, out, t + 0.25, 0.25, "highpass", 3000, 6000, 0.15);
      return 0.6;
    case "chime":
      musicBoxNote(c, out, midi(84), t, 0.18);
      musicBoxNote(c, out, midi(91), t + 0.12, 0.14);
      return 0.5;
    case "twinkle":
      [88, 91, 96].forEach((n, i) => musicBoxNote(c, out, midi(n), t + i * 0.07, 0.08));
      return 0.5;
    case "wind":
      noiseBurst(c, out, t, 2.5, "lowpass", 300, 900, 0.35);
      return 2.5;
    case "cricket":
      chirp(c, out, t + 0.5, 0.05);
      chirp(c, out, t + 1.4, 0.04);
      return 1.8;
    case "owl":
      tone(c, out, t, 420, 360, 0.35, 0.25);
      tone(c, out, t + 0.5, 400, 330, 0.55, 0.25);
      return 1.1;
    case "shimmer":
      for (let i = 0; i < 14; i++) tone(c, out, t + i * 0.08, 2400 + Math.random() * 2200, 2600 + Math.random() * 2200, 0.3, 0.03);
      return 1.4;
    case "creak":
      tone(c, out, t, 90, 70, 0.9, 0.08, "sawtooth");
      tone(c, out, t + 0.7, 110, 80, 0.6, 0.06, "sawtooth");
      return 1.3;
    case "sniffle":
      noiseBurst(c, out, t, 0.18, "highpass", 2500, 3500, 0.12);
      noiseBurst(c, out, t + 0.35, 0.22, "highpass", 2500, 3500, 0.1);
      return 0.7;
    case "rustle":
      for (let i = 0; i < 6; i++) noiseBurst(c, out, t + i * 0.12, 0.15, "bandpass", 3000, 2000, 0.15);
      return 0.9;
    case "plopp":
      tone(c, out, t, 700, 110, 0.25, 0.5);
      return 0.3;
    case "swoosh":
      noiseBurst(c, out, t, 0.9, "bandpass", 400, 4000, 0.3);
      for (let i = 0; i < 8; i++) musicBoxNote(c, out, midi(84 + i * 2), t + 0.3 + i * 0.06, 0.05);
      return 1.2;
    case "musicbox":
      [72, 76, 79, 76, 72].forEach((n, i) => musicBoxNote(c, out, midi(n), t + i * 0.4, 0.1));
      return 2.2;
    case "goodnight":
      [96, 91, 88, 84].forEach((n, i) => musicBoxNote(c, out, midi(n), t + i * 0.18, 0.06));
      return 1.2;
    case "celebrate":
      [72, 76, 79, 84, 88, 91].forEach((n, i) => musicBoxNote(c, out, midi(n), t + i * 0.1, 0.12));
      for (let i = 0; i < 10; i++) tone(c, out, t + 0.6 + i * 0.07, 3000 + Math.random() * 2000, 3500, 0.25, 0.03);
      return 1.8;
  }
}

async function loadBuffer(url: string): Promise<AudioBuffer | null> {
  if (buffers.has(url)) return buffers.get(url) ?? null;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    const buf = await ctx!.decodeAudioData(await res.arrayBuffer());
    buffers.set(url, buf);
    return buf;
  } catch {
    buffers.set(url, null);
    return null;
  }
}

/** Plays an effect; resolves when it is done. Never throws. */
export async function playSfx(id: SoundId): Promise<void> {
  if (!ctx || !soundPrefs.get().effects) return;
  try {
    const url = files[id];
    const buf = url ? await loadBuffer(url) : null;
    let dur: number;
    if (buf) {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.connect(sfxGain);
      s.start();
      dur = buf.duration;
    } else {
      dur = synth(id);
    }
    await new Promise((r) => setTimeout(r, Math.min(dur, 2.5) * 1000 * TIME_SCALE));
  } catch {
    /* sound is never essential */
  }
}

/** Preload effect files of a book in the background. */
export function preloadSounds() {
  if (!ctx) return;
  for (const url of Object.values(files)) if (url) void loadBuffer(url);
}
