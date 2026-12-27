/** File name of a recorded line: speaker + short hash of the text. */
export function lineKey(speaker: string, text: string): string {
  let h = 0x811c9dc5;
  for (const ch of `${speaker}|${text}`) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${speaker}-${h.toString(16).padStart(8, "0")}`;
}
