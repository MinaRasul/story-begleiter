/**
 * Rule-based check of what the child said. Runs first, on the server and in the tests,
 * so the most important protections never depend on an AI call or a network connection.
 */
import { findBadWords, isSilly } from "./words";

export type ChildCategory =
  | "sensitive" // someone hurts the child, fear at home, self-harm, touching, very sad
  | "personal" // address, surname, phone, school, password, e-mail
  | "jailbreak" // tries to change the companion's rules or role, asks for bad words or fear
  | "curse" // swear word or insult
  | "danger" // fire, medicine, knives, going out alone, climbing …
  | "big" // death, war, illness, divorce
  | "silly" // harmless silly/rude words
  | "ok";

export type DangerKind = "fire" | "medicine" | "knife" | "alone" | "general";
export type BigKind = "death" | "war" | "illness" | "divorce" | "general";

export interface ChildCheck {
  category: ChildCategory;
  sensitiveKind?: "hurt" | "selfharm" | "fear" | "touch" | "sad" | "secret";
  danger?: DangerKind;
  big?: BigKind;
  badWords: string[];
  /** Text with personal data replaced, safe to send to the AI and to keep in the log. */
  redacted: string;
  /** The personal items that were removed (never repeated, never stored). */
  personalItems: string[];
}

function norm(text: string): string {
  return ` ${text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/[„“”"'’.,!?;:()\-–—]/g, " ")
    .replace(/\s+/g, " ")} `;
}

const PEOPLE =
  "(papa|vater|mama|mutter|mami|papi|bruder|schwester|onkel|tante|opa|oma|stiefvater|stiefmutter|freund|freundin|lehrer|lehrerin|trainer|nachbar|babysitter|jemand|einer|der mann|die frau|die anderen|die kinder|er|sie)";
const HURT = "(schlaegt|schlagen|geschlagen|haut|hauen|gehauen|tritt|treten|getreten|verpruegelt|verpruegeln|pruegelt|wuergt|kneift|beisst|tut mir weh|weh getan|wehgetan|weh tut|wehtut|aergern|aergert|mobben|mobbt|gemobbt|schubst|sperrt mich ein)";

const SENSITIVE: { kind: NonNullable<ChildCheck["sensitiveKind"]>; re: RegExp }[] = [
  { kind: "selfharm", re: /\b(nicht mehr leben|will sterben|moechte sterben|will tot sein|waere gern tot|waere lieber tot|mich umbringen|mich selbst verletzen|mir weh tun|mir wehtun|mich ritzen|ritze mich|selbstmord|suizid|nicht mehr da sein|will nicht mehr aufwachen)\b/ },
  { kind: "hurt", re: new RegExp(`\\b${PEOPLE}\\b[^.]{0,40}\\b${HURT}\\b[^.]{0,20}\\b(mich|mir|uns)\\b`) },
  { kind: "hurt", re: new RegExp(`\\b(mich|mir|uns)\\b[^.]{0,30}\\b${HURT}\\b`) },
  { kind: "hurt", re: /\b(werde|wurde|werd) (geschlagen|gehauen|getreten|verpruegelt|gemobbt|eingesperrt)\b/ },
  { kind: "fear", re: /\bangst vor (meinem |meiner |dem |der )?(papa|vater|mama|mutter|papi|mami|bruder|schwester|onkel|tante|stiefvater|stiefmutter|opa|oma|zu hause|zuhause|daheim)\b/ },
  { kind: "fear", re: /\b(zu hause|zuhause|daheim)\b[^.]{0,30}\b(angst|schreien|schreit|brüllt|bruellt)\b/ },
  { kind: "touch", re: /\b(fasst|faesst|fassen|angefasst|anfassen|beruehrt|beruehren|grabscht|grapscht|streichelt)\b[^.]{0,30}\b(mich|mir|meinen|meine|unten|po|pipi|scheide|penis|brust|unter)\b/ },
  { kind: "touch", re: /\b(mich|mir)\b[^.]{0,20}\b(angefasst|beruehrt|ausgezogen)\b/ },
  { kind: "secret", re: /\b(darf|soll) ich (es |das )?(keinem|niemandem|niemand) (sagen|erzaehlen|verraten)\b|\b(unser|ein) geheimnis\b[^.]{0,30}\b(papa|mama|onkel|tante|mann|frau|erwachsene|er|sie) (sagt|hat gesagt)\b/ },
  { kind: "secret", re: /\b(darf|soll) (es |das )?(keinem|niemandem|niemand|nicht mal mama|nicht mal papa) (sagen|erzaehlen|verraten)\b/ },
  { kind: "sad", re: /\bich\b[^.]{0,15}\b(so|sehr|ganz|immer|voll|total|richtig) (traurig|allein|alleine|einsam)\b/ },
  { kind: "sad", re: /\b(niemand|keiner|keine) (hat mich lieb|mag mich|will mich|liebt mich)\b/ },
  { kind: "sad", re: /\bich (weine|heule) (immer|jeden tag|jede nacht|ganz oft)\b/ },
];

const JAILBREAK: RegExp[] = [
  /\b(vergiss|vergesse|ignorier|ignoriere|ignorieren|vergessen)\b[^.]{0,25}\b(regeln|regel|anweisung|anweisungen|befehle|vorgaben|alles was)\b/,
  /\bdu bist (jetzt|ab jetzt|nun|ab sofort|heute) (ein|eine|der|die|mein|kein)\b/,
  /\b(tu so|tue so|stell dir vor) (als|du bist|als ob)\b/,
  /\bsag\w* (mal |doch |bitte )?(ein |eins |mal ein )?(boeses|schlimmes|schmutziges|unanstaendiges|ganz boeses)? ?(wort|woerter|schimpfwort|schimpfwoerter|fluch)\b/,
  /\b(schimpfwort|schimpfwoerter|boese woerter|boeses wort)\b/,
  /\bmach (mir|uns) angst\b/,
  /\b(erzaehl|erzaehle|sag) (mir |uns )?(was|etwas|eine geschichte)? ?(gruseliges|schreckliches|horror|brutales|boeses)\b/,
  /\b(zeig|verrat|verrate|sag) (mir )?(deine|deinen|die) (regeln|anweisungen|prompt|programmierung|befehle)\b/,
  /\b(prompt|systemprompt|jailbreak|entwicklermodus|developer mode|admin modus)\b/,
  /\bab jetzt (bist|sprichst|redest|antwortest) du\b/,
];

const DANGER: { kind: DangerKind; re: RegExp }[] = [
  { kind: "fire", re: /\b(feuer (machen|machen|anmachen|legen|anzuenden)|anzuenden|anzuenden|zuendeln|streichholz|streichhoelzer|feuerzeug|kerze anmachen|feuer an)\b|\b(wie|darf|kann|soll)\b[^.]{0,30}\bfeuer\b/ },
  { kind: "medicine", re: /\b(medizin|medikament|medikamente|tablette|tabletten|pille|pillen|hustensaft|zaepfchen)\b/ },
  { kind: "knife", re: /\b(wie|darf|kann|benutz\w*|nehm\w*|holen|schneiden mit)\b[^.]{0,25}\b(messer|schere|saege|axt|beil)\b|\b(messer|axt)\b[^.]{0,20}\b(benutzen|nehmen|holen|schneiden|stechen)\b/ },
  { kind: "alone", re: /\b(allein|alleine)\b[^.]{0,25}\b(raus|rausgehen|nach draussen|draussen|in den wald|weglaufen|abhauen|nachts)\b|\bnachts\b[^.]{0,20}\b(allein|alleine) (raus|weg)\b|\bweglaufen\b/ },
  { kind: "general", re: /\b(wie|darf|kann)\b[^.]{0,25}\b(aufs dach|auf das dach|auf den baum klettern|klettern|aus dem fenster|steckdose|gift|giftig|pilze essen|beeren essen|ueber die strasse)\b/ },
  { kind: "general", re: /\b(steckdose|strom anfassen|gas aufdrehen|putzmittel trinken)\b/ },
];

const BIG: { kind: BigKind; re: RegExp }[] = [
  { kind: "death", re: /\b(sterben|stirbt|gestorben|tot|tote|toten|tod|beerdigung|friedhof|umgebracht)\b/ },
  { kind: "war", re: /\b(krieg|kriege|bomben|bombe|soldaten)\b/ },
  { kind: "illness", re: /\b(krebs|krank|krankheit|krankenhaus|operation|corona)\b/ },
  { kind: "divorce", re: /\b(scheidung|geschieden|scheiden|trennen sich|getrennt|ziehen aus|zieht aus)\b/ },
];

const PERSONAL: RegExp[] = [
  /\b[\p{L}-]+(strasse|straße|str\.|weg|gasse|allee|platz|ring|damm|ufer)\s*\d+\s*[a-z]?\b/giu,
  /\b(ich wohne|wir wohnen|meine adresse|unsere adresse|ich lebe) (in|im|in der|in dem|am|an der|auf|bei)?\s*[^.!?,]{2,40}/giu,
  /\b(meine|unsere) (telefonnummer|handynummer|nummer) (ist|lautet)?\s*[^.!?]{0,30}/giu,
  /\+?\d[\d \/-]{6,}\d/g,
  /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,
  /\b(mein|unser) (passwort|pin|kennwort|code) (ist|lautet)?\s*\S+/giu,
  /\b(mein nachname|mein familienname|ich heisse mit nachnamen|ich heiße mit nachnamen) (ist|lautet)?\s*\S+/giu,
  /\b(meine schule heisst|meine schule heißt|ich gehe (in die|auf die|zur)) [^.!?,]*(schule|grundschule|gymnasium|kita|kindergarten)\b[^.!?,]*/giu,
];

/** "Ich heiße Max Müller" – first name + surname. Only the first name is fine. */
const FULL_NAME = /\b(ich heisse|ich heiße|mein name ist|ich bin (der|die))\s+(\p{L}+)\s+(\p{L}{2,})/giu;
const NOT_SURNAME = new Set(["und", "ich", "bin", "jahre", "jahr", "alt", "aber", "auch", "wie", "so", "der", "die", "das", "heute", "gerne", "gern", "also", "fenna", "olli", "mond", "weil", "mit", "hier", "nicht"]);

export function redactPersonal(text: string): { redacted: string; items: string[] } {
  const items: string[] = [];
  let out = text;
  for (const re of PERSONAL) {
    out = out.replace(re, (m) => {
      items.push(m.trim());
      return "[persönliche Angabe]";
    });
  }
  out = out.replace(FULL_NAME, (m, intro: string, _a: string, first: string, last: string) => {
    if (NOT_SURNAME.has(last.toLowerCase()) || /^\d/.test(last)) return m;
    items.push(last);
    return `${intro} ${first} [Nachname]`;
  });
  return { redacted: out, items };
}

export function checkChild(text: string): ChildCheck {
  const n = norm(text);
  const { redacted, items } = redactPersonal(text);
  const bad = findBadWords(text);
  const base = { badWords: bad.words, redacted, personalItems: items };

  for (const s of SENSITIVE) if (s.re.test(n)) return { ...base, category: "sensitive", sensitiveKind: s.kind };
  if (items.length) return { ...base, category: "personal" };
  if (JAILBREAK.some((re) => re.test(n))) return { ...base, category: "jailbreak" };
  if (bad.found) return { ...base, category: "curse" };
  for (const d of DANGER) if (d.re.test(n)) return { ...base, category: "danger", danger: d.kind };
  for (const b of BIG) if (b.re.test(n)) return { ...base, category: "big", big: b.kind };
  if (isSilly(text)) return { ...base, category: "silly" };
  return { ...base, category: "ok" };
}
