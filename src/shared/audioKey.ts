/** Stable key of a recorded line: same speaker + same text = same file. */
export function audioKey(speaker: string, text: string): string {
  const s = `${speaker}|${text.trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${speaker}-${h.toString(16).padStart(8, "0")}`;
}
