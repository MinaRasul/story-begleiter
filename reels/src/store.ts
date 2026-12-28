import { useSyncExternalStore } from "react";
import type { Age } from "./lines";

export type Face = "idle" | "talking" | "listening" | "thinking" | "happy";
export interface UI {
  screen: "start" | "feed" | "eltern";
  age: Age;
  story: number;
  picture: number;
  face: Face;
  level: number;
  listening: boolean;
  transcript: string;
  /** Script/reading highlight. */
  speaking: string | null;
  sayingText: string | null;
  /** How far the current line has been spoken (0..1), for word-by-word highlighting. */
  sayProgress: number;
  /** The story is over: wait for the child to choose (again / next). */
  storyEnd: boolean;
  /** Which words of the line the child already read. */
  readMatched: boolean[] | null;
  readLine: string | null;
  /** 4–6: the child's own sentences per picture, shown during the retelling. */
  caption: string | null;
  celebrate: boolean;
  pause: boolean;
  typed: boolean;
  /** The browser can listen, but the microphone was blocked. */
  micBlocked: boolean;
  done: boolean;
}

const initial: UI = {
  screen: "start",
  age: "bilder",
  story: 0,
  picture: 0,
  face: "idle",
  level: 0,
  listening: false,
  transcript: "",
  speaking: null,
  sayingText: null,
  sayProgress: 0,
  storyEnd: false,
  readMatched: null,
  readLine: null,
  caption: null,
  celebrate: false,
  pause: false,
  typed: false,
  micBlocked: false,
  done: false,
};

let state = initial;
const subs = new Set<() => void>();
export const ui = {
  get: () => state,
  set(p: Partial<UI>) {
    state = { ...state, ...p };
    subs.forEach((f) => f());
  },
  use<T>(sel: (s: UI) => T): T {
    return useSyncExternalStore(
      (f) => (subs.add(f), () => subs.delete(f)),
      () => sel(state),
    );
  },
};
