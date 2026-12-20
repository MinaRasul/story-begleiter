import { createStore } from "./store";

export type FaceState = "idle" | "talking" | "listening" | "thinking" | "happy" | "sleepy";

/** What the reading screen shows right now. Written by the story engine, read by the components. */
export const ui = createStore({
  face: "idle" as FaceState,
  /** Character id currently speaking (for the spotlight in the theatre script). */
  speaker: null as string | null,
  /** Mouth opening 0–1 while talking. */
  level: 0,
  /** Live transcript under the device (bad words already masked). */
  transcript: "",
  listening: false,
  /** Waiting for a tap on the big mic button (auto-listen off, or the browser needs a tap). */
  needTap: false,
  /** Browser has no speech recognition (or the microphone was refused): show the small text field. */
  typed: false,
  micDenied: false,
  /** Zusammen lesen / Theater: the line the child reads, with recognised words. */
  readLine: null as null | { text: string; matched: boolean[]; helped: boolean[] },
  /** Theatre: index of the script line being spoken. */
  scriptIndex: -1,
  pageIndex: 0,
  /** Page turn animation running: direction 1 = forward. */
  turning: 0,
  /** Safety pause: calm screen for the parent. */
  paused: false,
  /** The story has started (after the first tap). */
  started: false,
  /** Short text of what is said, shown small under the device for parents watching. */
  caption: "",
});

// Automated read-throughs (?schnell=1) can watch what the companion says.
if (typeof window !== "undefined" && /[?&]schnell=1/.test(window.location.search)) (window as unknown as { __ui: typeof ui }).__ui = ui;

export function resetUi() {
  ui.set({
    face: "idle",
    speaker: null,
    level: 0,
    transcript: "",
    listening: false,
    needTap: false,
    readLine: null,
    scriptIndex: -1,
    pageIndex: 0,
    turning: 0,
    paused: false,
    started: false,
    caption: "",
  });
}
