/** Turn-taking rules and the reading matcher. Pure functions, tested in tests/. */

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/(\p{L})['’]s\b/gu, "$1s")
    .replace(/[„“”"'’.,!?;:()…\-–—]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Child wants the next page: "weiter", "nächste Seite", "und dann?", "fertig" … */
export function isContinueIntent(text: string, afterAskContinue = false): boolean {
  const t = ` ${words(text).join(" ")} `;
  const n = words(text).length;
  if (/ (naechste|nächste|naechsten|nächsten) seite /.test(t)) return true;
  if (/ (weiterlesen|umblaettern|umblättern|weiterblaettern|weiterblättern) /.test(t)) return true;
  if (/ und dann /.test(t) && n <= 4) return true;
  if (/ (weiter|fertig|los|next) /.test(t) && n <= 4) return true;
  if (afterAskContinue && n <= 4 && /^ (ja|jaa|jaaa|jo|okay|ok|gerne|gern|klar|ja bitte|ja gerne|yes|mhm|jup) /.test(t)) return true;
  return false;
}

/** "Nein" after "Sollen wir weiterlesen?": keep talking. */
export function isDecline(text: string): boolean {
  return /^(nein|nee|ne|noch nicht|nicht weiter|warte)\b/.test(words(text).join(" "));
}

/** Did the child ask a question of their own? (for the parent log) */
export function isChildQuestion(text: string): boolean {
  if (text.trim().endsWith("?")) return true;
  return /^(warum|wieso|weshalb|wer|wie|was|wo|wohin|woher|wann|welche|welcher|welches|hat|ist|kann|darf|gibt|bist|hast|kannst|magst|weisst|weißt|sind|haben|wird|wollen|willst)\b/.test(
    words(text).join(" "),
  );
}

// ---------------------------------------------------------------- reading

/** Lowercase, no punctuation: the words of a line as the child should say them. */
export function lineWords(line: string): string[] {
  return words(line).map((w) => w.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue"));
}

function lev(a: string, b: string): number {
  if (a === b) return 0;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

const NUMBERS: Record<string, string> = { "1": "eins", "2": "zwei", "3": "drei", "4": "vier", "5": "fuenf" };

/** Tolerant word match: speech recognition mishears, children mispronounce. */
export function similarWord(heard: string, expected: string): boolean {
  const h = NUMBERS[heard] ?? heard;
  if (h === expected) return true;
  if (expected.length <= 3) return h === expected || (expected === "bin" && h === "bins") || lev(h, expected) <= (expected.length === 3 ? 1 : 0);
  const d = lev(h, expected);
  return d <= Math.max(1, Math.floor(expected.length / 4));
}

export interface ReadProgress {
  /** For each expected word: was it heard? */
  matched: boolean[];
  /** Share of expected words heard (0–1). */
  ratio: number;
  /** Index of the first word not yet heard after the last heard one. */
  nextIndex: number;
}

/**
 * Compares what was heard with the expected line. Words are matched in order, but the child
 * may skip or repeat words. Recognition of "Ich bin's" as "ich bins" etc. is tolerated.
 */
export function readProgress(expectedLine: string, heard: string): ReadProgress {
  const exp = lineWords(expectedLine);
  const got = lineWords(heard);
  const matched = exp.map(() => false);
  let pos = 0;
  for (const g of got) {
    // look ahead a few words for a match (child skipped a word)
    for (let k = pos; k < Math.min(exp.length, pos + 4); k++) {
      if (!matched[k] && similarWord(g, exp[k])) {
        matched[k] = true;
        pos = k + 1;
        break;
      }
    }
  }
  const count = matched.filter(Boolean).length;
  let last = -1;
  matched.forEach((m, i) => (m ? (last = i) : null));
  return { matched, ratio: exp.length ? count / exp.length : 1, nextIndex: last + 1 };
}

/** The original words of the line (with punctuation), for the help "Ich lese mit dir: …". */
export function displayWords(line: string): string[] {
  return line.split(/\s+/).filter((w) => /\p{L}/u.test(w));
}

/** Before the story: does the child want to start reading now? */
export function isStartStoryIntent(text: string, afterInvite = false): boolean {
  const t = ` ${words(text).join(" ")} `;
  const n = words(text).length;
  if (/ (geschichte|vorlesen|lesen|lies|anfangen|fang|starten|buch) /.test(t) && !/ (nicht|kein|keine) /.test(t)) return true;
  if (/ (los|weiter|fertig) /.test(t) && n <= 4) return true;
  if (afterInvite && n <= 4 && /^ (ja|jaa|jaaa|jo|okay|ok|gerne|gern|klar|ja bitte|ja gerne|yes|mhm|jup|au ja) /.test(t)) return true;
  return false;
}

/** After the story: is the child saying goodbye / done? */
export function isGoodbye(text: string): boolean {
  const t = ` ${words(text).join(" ")} `;
  const n = words(text).length;
  if (/ (tschuess|tschüss|tschüs|tschues|bye|ciao|auf wiedersehen|gute nacht|bis bald|bis morgen) /.test(t)) return true;
  return n <= 3 && /^ (nein|nee|ne|fertig|nichts|nix|ende) /.test(t);
}
