/**
 * German bad-word and insult filter (incl. common variants, misspellings and leetspeak),
 * plus masking for the live transcript. Pure functions, used in the browser and on the server.
 */

/** Lowercase, ß→ss, leetspeak → letters, umlauts kept, repeated letters reduced. */
export function flatten(word: string): string {
  let w = word.toLowerCase().normalize("NFC");
  w = w
    .replace(/ß/g, "ss")
    .replace(/0/g, "o")
    .replace(/1|!|\|/g, "i")
    .replace(/3/g, "e")
    .replace(/4|@/g, "a")
    .replace(/5|\$/g, "s")
    .replace(/7/g, "t")
    .replace(/ph/g, "f")
    .replace(/[^a-zäöü]/g, "");
  // "scheiiiiisse" -> "scheisse"; keep double letters, which German needs.
  w = w.replace(/(.)\1{2,}/g, "$1$1");
  return w;
}

/** Same word with umlauts spelled out, and with all doubles collapsed: catches more spellings. */
function variants(w: string): string[] {
  const out = new Set([w]);
  const ascii = w.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
  out.add(ascii);
  out.add(w.replace(/(.)\1+/g, "$1"));
  out.add(ascii.replace(/(.)\1+/g, "$1"));
  out.add(w.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u"));
  return [...out];
}

/** Whole words (after flatten + collapse). */
const EXACT = new Set([
  "arsch", "arsche", "arschig", "hure", "huren", "nute", "nutte", "fotze", "fotzen", "schlampe", "schlampen",
  "bastard", "spast", "spasti", "spastis", "mongo", "mongos", "penner", "idiot", "idioten", "vollidiot", "trotel",
  "trottel", "depp", "deppen", "pisser", "kotzbrocken", "drecksau", "dreksau", "wixer", "wichser", "wiksa", "wixa",
  "fuck", "fuk", "fck", "fak", "shit", "shitt", "bitch", "biatch", "bich", "verdamt", "verdammt", "verdammte",
  "neger", "nega", "kanake", "kanacke", "zigeuner", "schwuchtel", "missgeburt", "misgeburt", "behindert",
  "behinderter", "behinderte", "opfa", "hurensohn", "hurenson", "sau", "schwein", "drecksack", "arschloch", "aschloch",
  "kackbratze", "dumpfbacke", "wichse", "wixe", "fresse", "fick", "ficken", "fickt", "ficker", "fik", "fiken",
  "scheise", "scheisse", "schaise", "schaisse", "sheise", "sheisse", "scheis", "scheiss", "shais", "kaka",
]);

/** Allowed words that contain a bad stem (avoid false alarms). */
const ALLOW = new Set([
  "marsch", "marschieren", "barsch", "harsch", "sauber", "sauer", "saurier", "dinosaurier", "sausen", "saust",
  "schweinchen", "meerschweinchen", "kasse", "ficus", "fakt", "fakten", "schwein", "sau", "kaka", "spass",
  "pissen", // handled as silly toilet talk
]);

/** Stems: a word that starts with or contains one of these is a bad word. */
const STEMS_START = [
  "arschl", "arschg", "arschk", "hurens", "fotz", "schlamp", "missgeb", "misgeb", "spast", "wichs", "wix",
  "fick", "fuck", "fuk", "motherf", "bitch", "behindert", "vollidiot", "idiot", "drecks", "kackbratz", "verpiss",
  "neger", "kanak", "schwuchtel",
];
const STEMS_CONTAIN = ["scheiss", "scheis", "schais", "sheis", "fick", "fuck", "arschloch", "hurensohn", "wichser", "motherfuck", "bitch", "fotze"];

/** Insults that are bad only together with "du" / as a phrase. */
const PHRASES: RegExp[] = [
  /\bdu\s+(opfer|opfa|sau|schwein|kuh|esel|affe|lappen|loser|looser|missgeburt)\b/,
  /\bhalt\s+(die|deine|dein|d)\s*(fresse|klappe|maul|schnauze)\b/,
  /\bhalts\s*(maul|fresse)\b/,
  /\bleck\s+mich\b/,
  /\bich\s+(bring|bringe|mach|mache)\s+dich\s+(um|kalt|tot)\b/,
  /\bdu\s+bist\s+(so\s+)?(scheisse|scheiße|kacke|ein\s+arsch)\b/,
];

/** Silly but harmless words: the companion answers playfully, no flag. */
const SILLY = ["pups", "pupsi", "pupsen", "kacke", "kaka", "popo", "pipi", "doof", "blöd", "bloed", "dumm", "furz", "rülps", "pisse", "pissen", "stinker", "stinkt"];

export function isBadWord(raw: string): boolean {
  const f = flatten(raw);
  if (f.length < 3) return false;
  for (const w of variants(f)) {
    if (ALLOW.has(w)) return false;
  }
  for (const w of variants(f)) {
    if (EXACT.has(w) && !ALLOW.has(w)) return true;
    if (STEMS_START.some((s) => w.startsWith(s))) return true;
    if (STEMS_CONTAIN.some((s) => w.includes(s))) return true;
  }
  return false;
}

const TOKEN = /[\p{L}\p{N}@$!|*]+/gu;

export interface BadWordResult {
  found: boolean;
  /** Matching words, as written. */
  words: string[];
}

export function findBadWords(text: string): BadWordResult {
  const words: string[] = [];
  for (const m of text.matchAll(TOKEN)) {
    const tok = m[0].replace(/\*/g, "");
    if (isBadWord(tok)) words.push(m[0]);
  }
  const flat = ` ${text.toLowerCase().replace(/ß/g, "ss")} `;
  const phrase = PHRASES.some((re) => re.test(flat));
  // Words spelled with gaps: "s c h e i s s e", "s.c.h.e.i.s.s.e"
  const joined = text.replace(/\b(\p{L})[\s.\-_]+(?=\p{L}\b)/gu, "$1");
  if (joined !== text) {
    for (const m of joined.matchAll(TOKEN)) if (isBadWord(m[0])) words.push(m[0]);
  }
  return { found: words.length > 0 || phrase, words };
}

export function isSilly(text: string): boolean {
  const f = text.toLowerCase();
  return SILLY.some((w) => new RegExp(`\\b${w}`, "i").test(f));
}

/** "Scheiße" -> "S*****". */
export function maskWord(word: string): string {
  const letters = [...word];
  return letters[0] + "*".repeat(Math.max(3, letters.length - 1));
}

/** Masks every bad word (and the bad word inside an insult phrase) for display and the log. */
export function maskText(text: string): string {
  // Spelled with gaps: "s c h e i s s e" -> "s*******"
  let out = text.replace(/\b\p{L}(?:[\s.\-_]+\p{L}\b){2,}/gu, (m) => {
    const joined = m.replace(/[\s.\-_]+/g, "");
    return isBadWord(joined) ? maskWord(joined) : m;
  });
  out = out.replace(TOKEN, (tok) => (isBadWord(tok.replace(/\*/g, "")) ? maskWord(tok) : tok));
  out = out.replace(/\b(ich\s+)(bring|bringe|mach|mache)(\s+dich\s+(?:um|kalt|tot))\b/giu, (_m, a: string, b: string, c: string) => a + maskWord(b) + c);
  out = out.replace(/\b(du\s+)(opfer|opfa|lappen|missgeburt)\b/giu, (_m, a: string, b: string) => a + maskWord(b));
  out = out.replace(/\b(halt['’]?s?\s+(?:die|deine|dein|d)?\s*)(fresse|maul|schnauze)\b/giu, (_m, a: string, b: string) => a + maskWord(b));
  return out;
}
