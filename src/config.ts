/**
 * App-wide settings. The product name lives only here, so the app can be renamed in one place.
 */
export const APP = {
  name: "Story-Begleiter",
  tagline: "Dein Geschichten-Begleiter liest mit dir, hört zu und spielt Theater.",
  /** What the companion calls itself when it talks about itself. */
  companionKind: "Geschichten-Begleiter",
} as const;

/**
 * Preview build (VITE_VORSCHAU=1): a static copy that runs without the server, e.g. as a claude.ai page.
 * No microphone (answers are typed), no live AI (pre-written safe lines), recorded voices + browser voice.
 */
export const PREVIEW = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_VORSCHAU === "1";

/** Default values of the settings in the parent area. */
export const DEFAULT_SETTINGS = {
  /** Silence after which a spoken conversation answer counts as finished (ms). */
  conversationEndSilenceMs: 2000,
  /** Silence after "Sollen wir weiterlesen?" before the page turns (ms). */
  continueSilenceMs: 8000,
  /** While reading aloud: pause allowed between two words (ms). */
  readingWordGapMs: 6000,
  /** While reading aloud: silence before the companion helps (ms). */
  readingHelpSilenceMs: 10000,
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

/**
 * Who is responsible for the test (shown on the consent screen and in the privacy policy).
 * Fill in before the link is shared: as long as a field is empty, the app shows a visible gap.
 */
export const RESPONSIBLE = {
  name: "Rasulova Minavar",
  address: "Innovation Center, Universität des Saarlandes",
  email: "rasulovaminavar@gmail.com",
};
