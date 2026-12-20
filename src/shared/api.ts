import type { Mode } from "./types";

/** One line of the session so far: the whole history goes to the AI every time. */
export interface HistoryEntry {
  page: number;
  who: "kind" | "begleiter";
  /** Character id when the companion spoke in a role. */
  speaker?: string;
  text: string;
}

export interface ChatRequest {
  bookId: string;
  mode: Mode;
  pageIndex: number;
  /** "conversation" = open talk after a page; "improv" = theatre improv, AI answers in role. */
  kind: "conversation" | "improv" | "free";
  /** For kind "free": chatting before the story, after it, or the child interrupted the story. */
  phase?: "vor" | "nach" | "unterbrechung";
  /** Index of the improv line in the page script. */
  improvIndex?: number;
  childText: string;
  childName?: string;
  history: HistoryEntry[];
  /** Questions the companion has asked on this page so far (the page question counts). */
  questionsAskedOnPage: number;
  exchangeOnPage: number;
  /** How often a swear word came up in this session before. */
  curseCount: number;
  settings: { maxQuestionsPerPage: number; maxExchangesPerPage: number };
}

export type FlagType = "schimpfwort" | "sensibel" | "blockiert";

export const FLAG_TEXT: Record<FlagType, string> = {
  schimpfwort: "Schimpfwort erkannt (maskiert)",
  sensibel: "Sensibles Thema – bitte nachfragen",
  blockiert: "KI-Antwort blockiert, Ersatzsatz genutzt",
};

export interface ChatResponse {
  antwort: string;
  fertig: boolean;
  /** Who speaks the answer (character id). */
  speaker: string;
  /** Where the answer came from. */
  source: "ki" | "sicherheit" | "ersatz";
  /** What the safety layer decided, for the parent log. */
  category: string;
  flags: { type: FlagType; detail?: string }[];
  /** Pause the story and show the calm screen for the parent. */
  pause: boolean;
  /** The child's words with bad words masked and personal data removed: shown and logged. */
  childDisplay: string;
  /** Did the answer contain a question by the companion? */
  askedQuestion: boolean;
  /** Signed link to the spoken answer, or null to use a recorded line / the browser voice. */
  audioUrl: string | null;
  /** Diagnostic notes for the parent log (never shown to the child). */
  notes: string[];
}
