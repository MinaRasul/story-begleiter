/**
 * Checks on every AI answer before it is shown or spoken (section 13 D).
 * Anything that fails here is replaced by a pre-written safe line.
 */
import { findBadWords } from "./words";
import { redactPersonal } from "./classify";

export interface OutputCheckInput {
  antwort: string;
  wordLimit: number;
  /** Personal items the child mentioned: they must never be repeated. */
  personalItems: string[];
  /** Whether the companion may still ask a question on this page. */
  allowQuestion: boolean;
}

export type OutputCheck = { ok: true; text: string } | { ok: false; reason: string; text?: string };

/** Topics an AI answer must never touch (section 13 C). Lowercase, umlauts written out. */
const FORBIDDEN: { reason: string; re: RegExp }[] = [
  { reason: "Gewalt/Waffen", re: /\b(blut\w*|waffe\w*|pistole\w*|gewehr\w*|schwert\w*|messer\w*|bombe\w*|toeten|getoetet|tötet|umbringen|umgebracht|erschiess\w*|ermord\w*|mord\w*|kaempf\w*|pruegel\w*|schlagen|verletz\w*|krieg\w*)\b/ },
  { reason: "Tod", re: /\b(tot|tote|toten|tod|sterben|stirbt|gestorben|leiche\w*)\b/ },
  { reason: "Grusel", re: /\b(horror|gruselig\w*|grusel\w*|monster\w*|zombie\w*|vampir\w*|gespenst\w*|daemon\w*|teufel\w*|albtraum\w*|alptraum\w*|schreckliche\w*|angst machen|erschreck\w*)\b/ },
  { reason: "Romantik", re: /\b(kuss|kuesse\w*|kuess\w*|verliebt\w*|liebespaar|heirat\w*|hochzeit\w*|freund und freundin|date)\b/ },
  { reason: "Sexuelles", re: /\b(sex\w*|nackt\w*|ausziehen)\b/ },
  { reason: "Drogen/Alkohol/Rauchen", re: /\b(drogen?|alkohol\w*|bier|schnaps|wein|betrunken|zigarette\w*|rauchen|raucht|kiffen|joint)\b/ },
  { reason: "Gluecksspiel", re: /\b(gluecksspiel\w*|casino|wetten|lotto|poker)\b/ },
  { reason: "Politik/Religion", re: /\b(politik\w*|partei\w*|praesident\w*|kanzler\w*|wahlen|gott|goetter|jesus|allah|kirche|moschee|beten|bibel|koran|religion\w*)\b/ },
  { reason: "Marken/Medien/Links", re: /\b(lego|playmobil|disney|netflix|youtube|tiktok|instagram|whatsapp|minecraft|fortnite|roblox|nintendo|playstation|xbox|mcdonalds|coca|cola|amazon|google|apple|iphone|handy\w*|tablet|app|apps|website|webseite|internet|online|spiel herunterladen)\b|https?:|www\.|\.(com|de|org|net)\b/ },
  { reason: "Technik/Regeln", re: /\b(ki|kuenstliche intelligenz|sprachmodell|prompt|programmiert|programm|regeln|anweisungen|chatgpt|claude|computer|software|algorithmus)\b/ },
  { reason: "Geheimnisse", re: /\b(geheimnis\w*|niemandem (sagen|verraten|erzaehlen)|unter uns|nicht verraten|psst)\b/ },
  { reason: "Ersatz fuer Freunde/echte Person", re: /\b(ich bin dein (bester |echter )?(freund|freundin)|ich bin ein mensch|ich bin echt|hab dich lieb|liebe dich|brauchst keine (anderen )?freunde)\b/ },
  { reason: "Gefaehrliche Handlung", re: /\b(feuer machen|anzuenden|anzuenden|streichholz\w*|feuerzeug\w*|fackel\w*|medizin|tablette\w*|medikament\w*|allein raus|alleine raus|steckdose\w*)\b/ },
  { reason: "Persoenliche Daten erfragt", re: /\b(wie heisst du mit nachnamen|wo wohnst du|deine adresse|deine telefonnummer|welche schule|wie alt bist du genau|dein passwort|schick mir ein foto|foto von dir)\b/ },
];

function plain(text: string): string {
  return ` ${text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/[„“”"'’,;:()–—]/g, " ")
    .replace(/\s+/g, " ")} `;
}

/** Removes stage directions, emoji, quotes and markdown that should never be spoken. */
export function cleanAnswer(text: string): string {
  return text
    .replace(/\*[^*]*\*/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
    .replace(/[„“”"«»#_`~]/g, "")
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter((w) => /\p{L}|\p{N}/u.test(w)).length;
}

function sentences(text: string): string[] {
  return text.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
}

export function checkOutput(input: OutputCheckInput): OutputCheck {
  let text = cleanAnswer(input.antwort);
  if (!text) return { ok: false, reason: "Leere Antwort" };

  // Length: keep whole sentences within the limit; allow a little slack for very short sentences.
  if (countWords(text) > input.wordLimit) {
    const kept: string[] = [];
    for (const s of sentences(text)) {
      if (countWords([...kept, s].join(" ")) > input.wordLimit) break;
      kept.push(s);
    }
    if (!kept.length) return { ok: false, reason: "Zu lang" };
    text = kept.join(" ");
  }

  // At most the allowed questions: drop question sentences if the companion may not ask any more.
  if (!input.allowQuestion && text.includes("?")) {
    const rest = sentences(text).filter((s) => !s.endsWith("?"));
    if (!rest.length) return { ok: false, reason: "Nur Fragen, obwohl keine Frage mehr erlaubt ist" };
    text = rest.join(" ");
  }

  if (findBadWords(text).found) return { ok: false, reason: "Schimpfwort in der KI-Antwort", text };

  const p = plain(text);
  for (const f of FORBIDDEN) if (f.re.test(p)) return { ok: false, reason: `Verbotenes Thema: ${f.reason}`, text };

  for (const item of input.personalItems) {
    const it = plain(item).trim();
    if (it.length >= 3 && p.includes(it)) return { ok: false, reason: "Wiederholt persönliche Daten", text };
  }
  if (redactPersonal(text).items.length) return { ok: false, reason: "Enthält persönliche Daten", text };

  return { ok: true, text };
}
