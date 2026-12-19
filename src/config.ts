/**
 * App-wide settings. The product name lives only here, so the app can be renamed in one place.
 */
export const APP = {
  name: "Story-Begleiter",
  tagline: "Dein Geschichten-Begleiter liest mit dir, hört zu und spielt Theater.",
  /** What the companion calls itself when it talks about itself. */
  companionKind: "Geschichten-Begleiter",
} as const;

/** Default values of the settings in the parent area. */
export const DEFAULT_SETTINGS = {
  /** Silence after which a spoken conversation answer counts as finished (ms). */
  conversationEndSilenceMs: 2000,
  /** Silence after "Sollen wir weiterlesen?" before the page turns (ms). */
  continueSilenceMs: 8000,
  /** While reading aloud: pause allowed between two words (ms). */
  readingWordGapMs: 4000,
  /** While reading aloud: silence before the companion helps (ms). */
  readingHelpSilenceMs: 6000,
  /** Questions the companion itself may ask per page (page question + follow-ups). */
  maxQuestionsPerPage: 2,
  /** Soft cap of conversation exchanges per page. */
  maxExchangesPerPage: 8,
  /** Share of words of a line that must be recognised to count as read. */
  readingThreshold: 0.65,
  /** 0.7–1.2 */
  voiceSpeed: 1,
  /** 0–1 */
  musicVolume: 0.5,
  autoListen: true,
};

export type Settings = typeof DEFAULT_SETTINGS;

/** Words per AI reply, by age mode. */
export const WORD_LIMIT = { bilderbuch: 30, lesen: 40, theater: 40 } as const;
