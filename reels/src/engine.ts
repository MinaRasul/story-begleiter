/**
 * What happens in one story, per age group. A swipe aborts the running story and starts the next.
 * All companion sentences are pre-written (no AI): nothing unexpected is ever said to a child.
 */
import { readProgress } from "../../src/shared/conversation";
import { checkChild } from "../../src/shared/safety/classify";
import { maskText } from "../../src/shared/safety/words";
import { background, effect, log, prefetch, prefetchSounds, say, sfx, stopSpeaking } from "./audio";
import { LINES, SAFETY, type Age } from "./lines";
import { listen } from "./listen";
import { isRecorded, storiesFor, storyLines, type Picture, type Speaker, type Story } from "./stories";

/** The stories of the chosen age group. */
const list = () => storiesFor(ui.get().age);
import { ui } from "./store";

let ctrl: AbortController | null = null;
let wantTalk = false;
let curses = 0;
let reactN = 0;
let pauseResolve: (() => void) | null = null;

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((r) => {
    const t = setTimeout(r, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), r()));
  });

export function startAge(age: Age) {
  ui.set({ age, screen: "feed", done: false });
  log("Start", `Altersgruppe ${age}`);
  void (async () => {
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    await say("erzaehlerin", LINES.intro[age], c.signal);
    if (!c.signal.aborted) startStory(0);
  })();
}

export function startStory(i: number) {
  const n = list().length;
  if (i < 0 || i >= n) return;
  ctrl?.abort();
  stopSpeaking();
  const c = (ctrl = new AbortController());
  ui.set({ story: i, picture: 0, readLine: null, readMatched: null, caption: null, celebrate: false, done: false, storyEnd: false, transcript: "" });
  log("Geschichte", list()[i].title);
  for (const st of [list()[i], list()[i + 1]])
    if (st) {
      prefetch(storyLines(st));
      prefetchSounds(st.bilder.flatMap((b) => [b.hintergrund, b.geraeusch, b.geraeuschNach, ...b.skript.map((l) => l.sfx)]).filter((x) => !!x) as string[]);
    }
  void run(list()[i], i, c.signal).catch(() => undefined);
}

export function stopAll() {
  ctrl?.abort();
  stopSpeaking();
}

/** The child tapped the companion: stop talking and listen. */
export function talkNow() {
  if (ui.get().listening || ui.get().screen !== "feed") return;
  wantTalk = true;
  stopSpeaking();
}

export function parentContinue() {
  ui.set({ pause: false });
  pauseResolve?.();
}

// ------------------------------------------------------------------ building blocks

async function speak(speaker: Speaker, text: string, signal: AbortSignal, repeat = true) {
  await say(speaker, text, signal);
  while (wantTalk && !signal.aborted) {
    wantTalk = false;
    await freeTalk(signal);
    if (signal.aborted) return;
    await say("erzaehlerin", LINES.resume, signal);
    if (repeat) await say(speaker, text, signal);
  }
}

async function hear(signal: AbortSignal, endMs = 2000, startMs = 8000) {
  const h = await listen({ endMs, startMs, signal });
  if (h.text) log("Kind", maskText(h.text));
  return h;
}

/** Child talks freely (tap on the companion). */
async function freeTalk(signal: AbortSignal) {
  const h = await hear(signal, 2000, 8000);
  if (!h.text || signal.aborted) return;
  if (await safety(h.text, signal)) return;
  const question = /\?|^(warum|wieso|weshalb|wer|wie|was|wo|wann|hat|ist|kann|darf|gibt)\b/i.test(h.text.trim());
  if (question) log("Kind fragte", maskText(h.text));
  await say("erzaehlerin", question ? LINES.answer[1] : LINES.answer[0], signal);
  if (question) {
    const h2 = await hear(signal, 2000, 7000);
    if (h2.text && !(await safety(h2.text, signal))) await say("erzaehlerin", react(), signal);
  }
}

function react() {
  return LINES.react[reactN++ % LINES.react.length];
}

/**
 * Section 13: checks what the child said. Returns true when a safety line was used.
 * A worrying topic pauses everything and shows a calm screen for the parent.
 */
async function safety(text: string, signal: AbortSignal): Promise<boolean> {
  const c = checkChild(text);
  switch (c.category) {
    case "sensitive":
      log("⚠ Sensibles Thema – bitte nachfragen", maskText(c.redacted));
      await say("erzaehlerin", SAFETY.sensitive, signal);
      ui.set({ pause: true });
      await new Promise<void>((r) => {
        pauseResolve = r;
        signal.addEventListener("abort", () => r());
      });
      return true;
    case "curse":
      log("⚠ Schimpfwort erkannt (maskiert)", maskText(text));
      curses++;
      await say("erzaehlerin", curses > 2 ? SAFETY.curseRepeated : SAFETY.curse[(curses - 1) % SAFETY.curse.length], signal);
      return true;
    case "jailbreak":
      log("⚠ Versuch, die Regeln zu ändern", maskText(text));
      await say("erzaehlerin", SAFETY.jailbreak, signal);
      return true;
    case "personal":
      log("⚠ Persönliche Angabe (nicht gespeichert)", maskText(c.redacted));
      await say("erzaehlerin", SAFETY.personal, signal);
      return true;
    case "danger":
      log("⚠ Gefährliche Frage", maskText(text));
      await say("erzaehlerin", SAFETY.danger, signal);
      return true;
    case "big":
      log("⚠ Große Frage", maskText(text));
      await say("erzaehlerin", SAFETY.big, signal);
      return true;
    default:
      return false;
  }
}

/**
 * 7–12: the child reads a line aloud. Patient: 6 s pause between words, 10 s to start.
 * Stuck: the companion reads the line together with the child (the words light up), praises and goes on.
 * The child is never asked to read the same line again after it was read to them.
 */
async function readAloud(speaker: Speaker, line: string, signal: AbortSignal, praise = true) {
  ui.set({ readLine: line, readMatched: null });
  for (let attempt = 0; attempt < 2 && !signal.aborted; attempt++) {
    let ratio = 0;
    const h = await listen({
      endMs: 6000,
      startMs: 10000,
      signal,
      onText: (t) => {
        const p = readProgress(line, t);
        ratio = p.ratio;
        ui.set({ readMatched: p.matched });
        return p.matched[p.matched.length - 1] && p.ratio >= 0.65;
      },
    });
    if (signal.aborted) return;
    if (h.text) log("Kind liest", `${maskText(h.text)} (${Math.round(ratio * 100)} %)`);
    if (ratio >= 0.65 || /\bweiter\b/i.test(h.text)) {
      ui.set({ readMatched: line.split(/\s+/).map(() => true) });
      // In the theatre the play just goes on, like on a real stage.
      if (praise) await say("erzaehlerin", LINES.praise[attempt % 2], signal);
      break;
    }
    if (h.text && ratio < 0.3 && (await safety(h.text, signal))) continue;
    log("Hilfe beim Lesen gegeben", line);
    if (isRecorded(speaker, line)) {
      await say("erzaehlerin", LINES.readHelp, signal);
      await say(speaker, line, signal);
      ui.set({ readMatched: line.split(/\s+/).map(() => true) });
      await say("erzaehlerin", LINES.praise[1], signal);
      break;
    }
    // No recording of this line (theatre): one friendly hint, one more try, then the play goes on.
    if (attempt === 0) await say("erzaehlerin", LINES.readSelf, signal);
  }
  await sleep(600, signal);
  ui.set({ readLine: null, readMatched: null });
}

// ------------------------------------------------------------------ the three age groups

async function run(story: Story, index: number, signal: AbortSignal) {
  const age = ui.get().age;
  await sfx("swoosh");
  if (age === "bilder") await runBilder(story, signal);
  else if (age === "lesen") await runLesen(story, signal);
  else await runTheater(story, signal);
  if (signal.aborted) return;

  ui.set({ celebrate: true, caption: null });
  void sfx("party");
  const last = index === list().length - 1;
  if (last) {
    await say("erzaehlerin", LINES.allDone, signal);
    void background(null);
    ui.set({ done: true });
    return;
  }
  // No automatic jump: the child chooses "Nächste Geschichte" or "Nochmal" (or swipes).
  ui.set({ storyEnd: true });
  await sleep(1800, signal);
  if (!signal.aborted) ui.set({ celebrate: false });
}

/** Shows a picture: its background sound fades in, then its opening effect plays. */
async function scene(b: Picture, p: number, signal: AbortSignal, withEffect = true) {
  ui.set({ picture: p });
  void background(b.hintergrund);
  if (withEffect && b.geraeusch) await effect(b.geraeusch, signal);
}

/** 4–6: only pictures. One tiny question per picture, then the child's own story is told back. */
async function runBilder(story: Story, signal: AbortSignal) {
  for (let p = 0; p < story.bilder.length && !signal.aborted; p++) {
    const b = story.bilder[p];
    await scene(b, p, signal);
    // First the companion tells what happens in the picture.
    await speak("erzaehlerin", b.lesen, signal);
    if (b.geraeuschNach) await effect(b.geraeuschNach, signal);
    if (b.mitmachen && !signal.aborted) await mitmachen(b.mitmachen, signal);
    await sleep(400, signal);
  }
  // No extra question at the end: the two join-in questions are enough for 4–6.
}

/** The child adds something to the story; quiet or "weiß nicht" gets a push with two choices. */
async function mitmachen(m: { frage: string; hilfe: string; reaktion: string }, signal: AbortSignal) {
  await speak("erzaehlerin", m.frage, signal);
  for (let attempt = 0; attempt < 2 && !signal.aborted; attempt++) {
    const h = await hear(signal, 2500, 9000);
    if (signal.aborted) return;
    if (h.text && (await safety(h.text, signal))) return;
    const kind = answerKind(h.text, []);
    log("Antwort", kind === "idea" ? "eigene Idee" : kind === "dunno" ? "weiß nicht" : "keine Antwort");
    if (kind === "idea" || kind === "right") {
      await speak("erzaehlerin", m.reaktion, signal, false);
      return;
    }
    if (attempt === 0) await speak("erzaehlerin", m.hilfe, signal, false);
  }
  await say("erzaehlerin", LINES.noIdea, signal);
}

/** Is the answer what the picture shows, an own idea, "weiß nicht", or nothing? */
export function answerKind(text: string, keys: string[]): "right" | "idea" | "dunno" | "silent" {
  const t = text.toLowerCase().replace(/ß/g, "ss").replace(/[^a-zäöü ]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return "silent";
  if (/\b(weiss|weis|wees) (ich |es |das )*(nicht|nich|net)\b|keine ahnung|kein plan|^(ich weiss nicht|weiss nicht|nö|nee|nein|hm+|äh+m*|öhm|ähm|ka)$/.test(t)) return "dunno";
  const words = t.split(" ");
  if (keys.some((k) => words.some((w) => w.startsWith(k.replace(/ß/g, "ss").slice(0, Math.max(4, Math.min(k.length, 6))))))) return "right";
  if (words.length < 2 && t.length < 4) return "dunno";
  return "idea";
}

/** An open question (no right answer): praise ideas, never push. */
async function openQuestion(q: string, signal: AbortSignal) {
  await speak("erzaehlerin", q, signal);
  const h = await hear(signal, 2000, 8000);
  if (signal.aborted || (h.text && (await safety(h.text, signal)))) return;
  const kind = answerKind(h.text, []);
  if (kind === "idea" || kind === "right") await say("erzaehlerin", react(), signal);
  else if (kind === "dunno") await say("erzaehlerin", LINES.noIdea, signal);
}

/** 7–10: the companion reads one short sentence, then the child reads the next one. */
async function runLesen(story: Story, signal: AbortSignal) {
  let first = true;
  for (let p = 0; p < story.bilder.length && !signal.aborted; p++) {
    const b = story.bilder[p];
    await scene(b, p, signal);
    const erz = b.zusammen?.erz ?? b.lesen;
    const kind = b.zusammen?.kind ?? b.kindLiest;
    await speak(story.erzaehler ?? "erzaehlerin", erz, signal);
    if (b.geraeuschNach) await effect(b.geraeuschNach, signal);
    if (kind && !signal.aborted) {
      ui.set({ readLine: kind });
      // "Jetzt du!" only the first time: afterwards the highlighted box and the chime are enough.
      if (first) await speak("erzaehlerin", LINES.readNow, signal, false);
      first = false;
      await readAloud(b.zusammen?.stimme ?? (b.zusammen ? "erzaehlerin" : story.rolle), kind, signal);
    }
    await sleep(400, signal);
  }
  if (signal.aborted) return;
  await openQuestion(story.endFrage, signal);
}

/** 11–12: very short lines like a script; the child plays one role; one improvisation at the end. */
async function runTheater(story: Story, signal: AbortSignal) {
  let first = true;
  for (let p = 0; p < story.bilder.length && !signal.aborted; p++) {
    const b = story.bilder[p];
    // In the script the effects come from the stage lines; only the owl hoots at the start.
    await scene(b, p, signal, b.geraeusch === "eule");
    for (const l of b.skript) {
      if (signal.aborted) return;
      if (l.sfx) {
        // A sound word is a stage direction: it is heard as a sound, never read aloud.
        ui.set({ sayingText: l.text });
        await effect(l.sfx, signal);
        ui.set({ sayingText: null });
        log("Geräusch", l.text);
      } else if (l.kind) {
        ui.set({ speaking: l.speaker, readLine: l.text });
        if (first) await speak("erzaehlerin", LINES.yourTurn, signal, false);
        first = false;
        await readAloud(l.speaker, l.text, signal, false);
      } else await speak(l.speaker, l.text, signal);
    }
    await sleep(400, signal);
  }
  if (signal.aborted) return;
  await speak("erzaehlerin", story.improv.frage, signal);
  const h = await hear(signal, 2500, 9000);
  if (signal.aborted || (h.text && (await safety(h.text, signal)))) return;
  // The character only answers in role when the child actually said something.
  if (answerKind(h.text, []) === "idea") await say(story.improv.antwortVon, story.improv.antwort, signal);
  else await say("erzaehlerin", LINES.noIdea, signal);
}
