import { useSyncExternalStore } from "react";

/** Tiny observable store for state the story engine changes and the screen shows. */
export function createStore<T extends object>(initial: T) {
  let state = initial;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set(patch: Partial<T> | ((s: T) => Partial<T>)) {
      const p = typeof patch === "function" ? patch(state) : patch;
      state = { ...state, ...p };
      subs.forEach((f) => f());
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => subs.delete(f);
    },
    use<R>(sel: (s: T) => R): R {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      return useSyncExternalStore(this.subscribe, () => sel(state), () => sel(state));
    },
  };
}

/** Speeds up all waits in automated read-throughs (?schnell=1). Never set for real sessions. */
export const TIME_SCALE = typeof location !== "undefined" && new URLSearchParams(location.search).has("schnell") ? 0.05 : 1;

export const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms * TIME_SCALE);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("abgebrochen", "AbortError"));
    });
  });
