/**
 * Preview only: when the app runs as a claude.ai page, the platform offers
 *   - dictation: the child's speech as text (Anthropic speech-to-text, the page never gets audio),
 *   - sample: Claude answers, on the viewer's own Claude account,
 *   - tts: natural voices.
 * Each is null where the view cannot offer it; the app then falls back (typed answers,
 * pre-written lines, recorded or browser voices). The full app with its own server never uses this.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Dictation = {
  start(o?: { language?: string }): Promise<void>;
  stop(): Promise<void>;
  active(): boolean;
  onPartial(h: (e: { text: string }) => void): () => void;
  onFinal(h: (e: { text: string }) => void): () => void;
  onState(h: (e: { state: string; reason?: string }) => void): () => void;
};
export type Sample = ((input: unknown, opts?: Record<string, unknown>) => Promise<{ text: string }>) & {
  json<T = unknown>(input: unknown, opts?: Record<string, unknown>): Promise<T>;
};
export type Tts = {
  speak(what: string | { text: string; voice?: string; rate?: number; language?: string }[], o?: Record<string, unknown>): Promise<{ playedMs: number }>;
  stop(): Promise<void>;
  onState(h: (e: { state: string; reason?: string }) => void): () => void;
};

export const claudeApi: { dictation: Dictation | null; sample: Sample | null; tts: Tts | null; loaded: boolean } = {
  dictation: null,
  sample: null,
  tts: null,
  loaded: false,
};

let loading: Promise<void> | null = null;
export function loadClaude(): Promise<void> {
  if (loading) return loading;
  const c = typeof window !== "undefined" ? (window as any).claude : undefined;
  if (!c?.use) {
    claudeApi.loaded = true;
    return (loading = Promise.resolve());
  }
  const one = (name: string) => Promise.resolve(c.use(name)).catch(() => null);
  loading = Promise.all([one("dictation"), one("sample"), one("tts")]).then(([d, s, t]) => {
    claudeApi.dictation = d;
    claudeApi.sample = s;
    claudeApi.tts = t;
    claudeApi.loaded = true;
  });
  return loading;
}
