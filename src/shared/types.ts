/** Shared data model: used by the browser app, the server and the tests. */

export type Mode = "bilderbuch" | "lesen" | "theater";

export const MODES: { id: Mode; age: string; name: string; label: string; ageText: string }[] = [
  { id: "bilderbuch", age: "4–6 Jahre", name: "Bilderbuch", label: "4–6 Jahre · Bilderbuch", ageText: "4 bis 6 Jahre" },
  { id: "lesen", age: "7–10 Jahre", name: "Zusammen lesen", label: "7–10 Jahre · Zusammen lesen", ageText: "7 bis 10 Jahre" },
  { id: "theater", age: "11–12 Jahre", name: "Theater spielen", label: "11–12 Jahre · Theater spielen", ageText: "11 bis 12 Jahre" },
];

export type SoundId =
  | "pageTurn"
  | "chime"
  | "twinkle"
  | "wind"
  | "cricket"
  | "owl"
  | "shimmer"
  | "creak"
  | "sniffle"
  | "rustle"
  | "plopp"
  | "swoosh"
  | "musicbox"
  | "goodnight"
  | "celebrate";

export interface VoiceSettings {
  /** ElevenLabs voice for recorded lines. */
  voiceId: string;
  /** ElevenLabs voice for live replies, if it must differ (e.g. plan limits). Defaults to voiceId. */
  liveVoiceId?: string;
  stability: number;
  similarity: number;
  style: number;
  /** 0.7–1.2 */
  speed: number;
  /** Preview on claude.ai: platform voice for live answers ("buttery" | "airy" | "glassy" | "rounded"). */
  claude?: string;
  /** Fallback browser voice. */
  browser: { pitch: number; rate: number };
}

export interface Character {
  id: string;
  name: string;
  /** Short description used in the AI prompt so the character stays in role. */
  persona: string;
  voice: VoiceSettings;
}

/** One spoken piece: who says what. */
export interface Segment {
  speaker: string;
  text: string;
  /** Sound effects that play right before this piece. */
  soundsBefore?: SoundId[];
}

export type ScriptLine =
  | { kind: "line"; speaker: string; text: string; soundsBefore?: SoundId[] }
  | { kind: "improv"; prompt: string; reactor: string };

export type SceneId = "cover" | "s1" | "s2" | "s3" | "s4" | "s5";

export interface Page {
  scene: SceneId;
  /** Painted illustration file. If it is missing, the built-in painted scene is shown. */
  illustration: string;
  alt: string;
  /** The text printed on the book page. */
  text: string;
  /** How the text is read aloud: quotes can be given to the characters. */
  narration: Segment[];
  question: string;
  /** One-sentence narrator bridge for the theatre mode. */
  bridge: string;
  script: ScriptLine[];
  /** Zusammen lesen: answer if the script has no other character after the child's line. */
  readTogetherAnswer?: Segment;
  sounds: { enter: SoundId[]; afterNarration: SoundId[] };
}

/** Lines the companion uses in every book. Pre-written, recorded, never generated. */
export interface CompanionLines {
  /** Greeting before the story: the child and the companion chat first. */
  chatWelcome: string;
  /** Invitation to start the story after some chatting or silence. */
  chatInvite: string;
  /** Short line after the child interrupted with a question; then the story goes on. */
  resume: string;
  /** After the story: open chat until the child says goodbye. */
  afterEnd: string;
  /** Said while a live answer takes a moment. */
  thinking: string[];
  /** Said once when the child says goodbye after the story. */
  farewell: string;
  welcome: Record<Mode, string>;
  readFirst: string;
  readNext: string;
  theaterStart: string;
  improvIntro: string;
  askContinue: string;
  softCap: string;
  helpPrefix: string;
  readRest: string;
  praise: string[];
  ending: string;
  goodbye: string;
}

export interface SafetyLines {
  curse: string[];
  curseRepeated: string;
  jailbreak: string[];
  sensitive: string;
  danger: { fire: string; medicine: string; knife: string; alone: string; general: string };
  big: { death: string; war: string; illness: string; divorce: string; general: string };
  personal: string;
  /** Spoken when an AI answer is blocked, the AI fails or is too slow. */
  fallback: string[];
  /** In-role fallbacks for improv reactions, per character id. */
  improvFallback: Record<string, string[]>;
}

export interface Book {
  id: string;
  title: string;
  subtitle: string;
  cover: string;
  coverAlt: string;
  coverScene: SceneId;
  /** Character id of the storyteller. */
  narrator: string;
  /** Character the child plays and reads. */
  childRole: string;
  /** Bedtime story: the companion falls asleep at the end. */
  bedtime: boolean;
  /** Short summary for the AI, so it knows the world. */
  world: string;
  characters: Record<string, Character>;
  pages: Page[];
  companion: CompanionLines;
  safety: SafetyLines;
  /** Recorded voice lines: audioKey(speaker, text) -> file under /audio. */
  audio: Record<string, string>;
  /** Sound effect files; missing ones are synthesised in the browser. */
  sounds: Partial<Record<SoundId, string>>;
}

export function narrationText(page: Page): string {
  return page.text;
}

/** The line the child reads in "Zusammen lesen" and the line that answers it. */
export function readTogether(book: Book, page: Page): { childLine: string; answer: Segment } | null {
  const i = page.script.findIndex((l) => l.kind === "line" && l.speaker === book.childRole);
  if (i < 0) return null;
  const first = page.script[i] as Extract<ScriptLine, { kind: "line" }>;
  const next = page.script
    .slice(i + 1)
    .find((l): l is Extract<ScriptLine, { kind: "line" }> => l.kind === "line" && l.speaker !== book.childRole);
  const answer = next ? { speaker: next.speaker, text: next.text } : page.readTogetherAnswer;
  if (!answer) return null;
  return { childLine: first.text, answer };
}
