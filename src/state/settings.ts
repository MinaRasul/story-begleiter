import { DEFAULT_SETTINGS, type Settings } from "../config";
import { createStore } from "./store";

// v2: longer reading pauses. Old saved values are not taken over.
const KEY = "sb.settings.v2";
const SOUND_KEY = "sb.sound";

function load<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export const settings = createStore<Settings>(load(KEY, DEFAULT_SETTINGS));
settings.subscribe(() => localStorage.setItem(KEY, JSON.stringify(settings.get())));

/** Speaker toggles, remembered on this device. */
export const soundPrefs = createStore(load(SOUND_KEY, { music: true, effects: true }));
soundPrefs.subscribe(() => localStorage.setItem(SOUND_KEY, JSON.stringify(soundPrefs.get())));

export function resetSettings() {
  settings.set(DEFAULT_SETTINGS);
}
