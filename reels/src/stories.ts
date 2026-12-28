import { lineKey } from "./key";
import type { Age } from "./lines";
import pictures from "./pictures.json";
import recorded from "./recorded.json";
/**
 * The short stories. One entry per story, 4 pictures each, same pictures for every age.
 * Adding a story = one more entry here + 4 pictures in public/bilder.
 */
export type Speaker = "erzaehlerin" | "fenna" | "olli" | "mond" | "igel" | "schnecke" | "rotkaeppchen" | "erzaehler";

export interface ScriptLine {
  speaker: Speaker;
  text: string;
  /** The child speaks this line (11–12). */
  kind?: boolean;
  /** A sound word ("Plopp!"): played as a sound effect, shown as a stage direction, never read aloud. */
  sfx?: Effekt;
}

/** Background sounds (loops) and short effects in public/klang. */
export type Hintergrund = "nacht" | "morgen" | "wind" | "regen";
export type Effekt = "eule" | "plopp" | "windstoss" | "plumps";

export interface Picture {
  img: string;
  /** Quiet background of this scene: forest at night, morning birds, wind, rain. */
  hintergrund: Hintergrund;
  /** Effect before the picture is told (4–6, 7–10). */
  geraeusch?: Effekt;
  /** Effect after the picture is told (4–6, 7–10). */
  geraeuschNach?: Effekt;
  /**
   * 4–6: after telling the picture, the child adds something to the story.
   * hilfe = the push with two choices when the child is quiet or says "weiß nicht";
   * reaktion = the companion's answer that fits this question.
   */
  mitmachen?: { frage: string; hilfe: string; reaktion: string };
  /** 7–10: one or two medium-length sentences. */
  lesen: string;
  /** 7–10 (older stories): the child reads this sentence aloud. */
  kindLiest?: string;
  /**
   * 7–10: a short part the companion reads (one sentence), then a part the child reads.
   * stimme = whose recording helps when the child is stuck (default: the narrator).
   */
  zusammen?: { erz: string; kind: string; stimme?: Speaker };
  /** 11–12: very short script lines. */
  skript: ScriptLine[];
}

export interface Story {
  id: string;
  title: string;
  /** Who tells this story (default: the companion's own voice). */
  erzaehler?: Speaker;
  /** Age groups that get this story (default: all). */
  alter?: Age[];
  /** Who the child plays in 11–12. */
  rolle: Speaker;
  bilder: Picture[];
  /** 7–10: one question at the end. */
  endFrage: string;
  /** 11–12: the improvisation prompt and the character's reply in role. */
  improv: { frage: string; antwortVon: Speaker; antwort: string };
}

/**
 * ElevenLabs voices (German library voices), swappable in one place.
 * Recordings are made once with eleven_multilingual_v2 and stored in public/audio.
 */
export const VOICES: Record<Speaker, { id: string; name: string }> = {
  erzaehlerin: { id: "NgJT2MH21QwkYX8nxGmP", name: "Annabell – warm, klar" },
  fenna: { id: "VD1if7jDVYtAKs4P0FIY", name: "Milly Maple – hell, neugierig" },
  olli: { id: "6qywo1mnr9QS1iNi67no", name: "Hannes – tief, freundlich" },
  mond: { id: "KSCfwwaXLQsqVymGuS2M", name: "Auré Lia – sanft, verträumt" },
  igel: { id: "DsJNFaZXbVnwO9Nycgo3", name: "Barnaby – frech, lustig" },
  schnecke: { id: "xLCJR8xcZX2YjImGFyGw", name: "Skittle Bee – frisch, neugierig" },
  rotkaeppchen: { id: "VD1if7jDVYtAKs4P0FIY", name: "Milly Maple – hell, neugierig" },
  /** Theatrical storyteller (a character, not a neutral voice), recorded with eleven_v3. */
  erzaehler: { id: "6H3bSMYtaOIq4PGDaXum", name: "Rumble Rufus – verspielter Geschichten-Erzähler" },
};

export const NAMES: Record<Speaker, string> = {
  erzaehlerin: "Erzählerin",
  fenna: "Fenna",
  olli: "Olli",
  mond: "Mond",
  igel: "Igel",
  schnecke: "Schnecke",
  rotkaeppchen: "Rotkäppchen",
  erzaehler: "Erzähler",
};

export const ALL_STORIES: Story[] = [
  {
    id: "rotkaeppchen",
    title: "Rotkäppchen und der hungrige Wolf",
    alter: ["lesen"],
    erzaehler: "erzaehler",
    rolle: "rotkaeppchen",
    bilder: [
      {
        img: "rotkaeppchen-1",
        hintergrund: "morgen",
        lesen: "",
        zusammen: { erz: "Rotkäppchen ging mit einem Korb voll Kuchen durch den Wald.", kind: "Ich bringe Oma Kuchen und Saft!", stimme: "rotkaeppchen" },
        skript: [],
      },
      {
        img: "rotkaeppchen-2",
        hintergrund: "morgen",
        lesen: "",
        zusammen: { erz: "Plötzlich stand ein großer Wolf mitten auf dem Weg.", kind: "Hallo, Wolf! Warum schaust du so traurig?", stimme: "rotkaeppchen" },
        skript: [],
      },
      {
        img: "rotkaeppchen-3",
        hintergrund: "morgen",
        lesen: "",
        zusammen: { erz: "Der Wolf hatte großen Hunger. Sein Bauch knurrte ganz laut.", kind: "Du darfst ein Stück Kuchen haben!", stimme: "rotkaeppchen" },
        skript: [],
      },
      {
        img: "rotkaeppchen-4",
        hintergrund: "morgen",
        lesen: "",
        zusammen: { erz: "Zusammen gingen sie zu Oma und aßen fröhlich Kuchen.", kind: "Mit Freunden schmeckt es am besten!", stimme: "rotkaeppchen" },
        skript: [],
      },
    ],
    endFrage: "Was würdest du dem Wolf mitbringen?",
    improv: { frage: "", antwortVon: "erzaehlerin", antwort: "" },
  },
  {
    id: "mond",
    title: "Fenna rettet den Mond",
    rolle: "fenna",
    bilder: [
      {
        img: "mond-1",
        hintergrund: "nacht",
        mitmachen: {
          frage: "Fenna will den Mond suchen. Was soll Fenna mitnehmen?",
          hilfe: "Vielleicht eine Taschenlampe? Oder ihr Kuscheltier? Was meinst du?",
          reaktion: "Oh ja, das nimmt Fenna mit! Los geht es.",
        },
        lesen: "Eines Nachts schaute die kleine Füchsin Fenna zum Himmel hinauf. Der Mond war verschwunden!",
        zusammen: { erz: "Eines Nachts schaute die kleine Füchsin Fenna zum Himmel hinauf.", kind: "Der Mond war verschwunden!" },
        skript: [
          { speaker: "erzaehlerin", text: "Nacht. Kein Mond." },
          { speaker: "fenna", text: "Wo ist der Mond hin? Ohne ihn kann ich nicht schlafen!", kind: true },
        ],
      },
      {
        img: "mond-2",
        hintergrund: "nacht",
        geraeusch: "eule",
        lesen: "Im dunklen Wald saß die Eule Olli auf einem Ast. „Ich weiß, wo der Mond ist“, sagte Olli leise.",
        zusammen: { erz: "Im dunklen Wald saß die Eule Olli auf einem Ast.", kind: "„Ich weiß, wo der Mond ist“, sagte Olli leise." },
        skript: [
          { speaker: "olli", text: "Huhu! Ich weiß es." },
          { speaker: "fenna", text: "Bitte zeig mir den Weg, Olli. Ich will dem Mond helfen!", kind: true },
        ],
      },
      {
        img: "mond-3",
        hintergrund: "nacht",
        mitmachen: {
          frage: "Der Mond steckt fest. Wie können Fenna und Olli helfen?",
          hilfe: "Ganz fest ziehen? Oder laut rufen? Sag es mir!",
          reaktion: "Gute Idee! Das probieren die beiden jetzt.",
        },
        lesen: "Der Mond steckte zwischen den Ästen des höchsten Baumes fest und weinte.",
        zusammen: { erz: "Der Mond steckte zwischen den Ästen des höchsten Baumes fest und weinte.", kind: "Keine Angst, Mond! Wir helfen dir.", stimme: "fenna" },
        skript: [
          { speaker: "mond", text: "Ich stecke fest." },
          { speaker: "fenna", text: "Halt durch, Mond! Wir holen dich ganz bestimmt da raus!", kind: true },
        ],
      },
      {
        img: "mond-4",
        hintergrund: "nacht",
        geraeusch: "plopp",
        lesen: "Fenna und Olli zogen und wackelten, bis der Mond frei war. Nun leuchtete er wieder hell.",
        zusammen: { erz: "Fenna und Olli zogen und wackelten, bis der Mond frei war.", kind: "Nun leuchtete er wieder hell." },
        skript: [
          { speaker: "erzaehlerin", text: "Wackel, wackel … Plopp!", sfx: "plopp" },
          { speaker: "mond", text: "Ich bin frei!" },
          { speaker: "fenna", text: "Wir haben es geschafft! Du bist frei, lieber Mond!", kind: true },
        ],
      },
    ],
    endFrage: "Wie hättest du dem Mond geholfen?",
    improv: { frage: "Was sagt Fenna jetzt zum Mond?", antwortVon: "mond", antwort: "Oh, danke, kleine Fenna!" },
  },
  {
    id: "ballon",
    title: "Fenna und der rote Ballon",
    rolle: "fenna",
    bilder: [
      {
        img: "ballon-1",
        hintergrund: "morgen",
        mitmachen: {
          frage: "Was würdest du mit dem Ballon machen?",
          hilfe: "Damit spielen? Oder ihn ganz fest halten? Was meinst du?",
          reaktion: "Oh, toll! Fenna hält ihn ganz fest.",
        },
        lesen: "Am Morgen fand die kleine Füchsin Fenna einen roten Ballon, der im Busch festhing.",
        zusammen: { erz: "Am Morgen fand die kleine Füchsin Fenna einen roten Ballon, der im Busch festhing.", kind: "Oh! Der ist ja schön!", stimme: "fenna" },
        skript: [
          { speaker: "erzaehlerin", text: "Ein Busch. Ein roter Ballon." },
          { speaker: "fenna", text: "Oh, ein roter Ballon! Der ist so schön, den nehme ich mit!", kind: true },
        ],
      },
      {
        img: "ballon-2",
        hintergrund: "wind",
        geraeusch: "windstoss",
        lesen: "Fenna zog an der Schnur. Da kam ein Windstoß, und der Ballon hob sie hoch in die Luft!",
        zusammen: { erz: "Fenna zog an der Schnur.", kind: "Da kam ein Windstoß, und der Ballon hob sie hoch in die Luft!" },
        skript: [
          { speaker: "erzaehlerin", text: "Ein Windstoß. Hui!", sfx: "windstoss" },
          { speaker: "fenna", text: "Hilfe, ich fliege! Der Wind trägt mich ganz hoch hinauf!", kind: true },
        ],
      },
      {
        img: "ballon-3",
        hintergrund: "wind",
        mitmachen: {
          frage: "Fenna ist hoch oben. Was ruft Fenna zu Olli?",
          hilfe: "Vielleicht: Hilfe? Oder: Hallo, Olli? Ruf mal laut!",
          reaktion: "Olli hat dich gehört! Er hilft ihr.",
        },
        lesen: "Da flog die Eule Olli herbei. „Keine Angst, ich bleibe bei dir!“, rief Olli.",
        zusammen: { erz: "Da flog die Eule Olli herbei. „Keine Angst, ich bleibe bei dir!“, rief Olli.", kind: "Danke, Olli! Wie komme ich wieder runter?", stimme: "fenna" },
        skript: [
          { speaker: "olli", text: "Keine Angst! Ich bin da." },
          { speaker: "fenna", text: "Olli, wie komme ich nur wieder runter auf die Wiese?", kind: true },
        ],
      },
      {
        img: "ballon-4",
        hintergrund: "morgen",
        geraeuschNach: "plumps",
        lesen: "Olli zeigte ihr den Weg, und Fenna landete sanft auf einer bunten Blumenwiese.",
        zusammen: { erz: "Olli zeigte ihr den Weg, und Fenna landete sanft auf einer bunten Blumenwiese.", kind: "Das war toll! Danke, Olli!", stimme: "fenna" },
        skript: [
          { speaker: "olli", text: "Langsam. Und jetzt: loslassen!" },
          { speaker: "erzaehlerin", text: "Plumps! Mitten in die Blumen.", sfx: "plumps" },
          { speaker: "fenna", text: "Das war toll! Danke, Olli, du bist ein echter Freund!", kind: true },
        ],
      },
    ],
    endFrage: "Wohin würdest du mit einem Ballon fliegen?",
    improv: { frage: "Was erzählt Fenna jetzt Olli?", antwortVon: "olli", antwort: "Huhu! Das war ein Abenteuer!" },
  },
  {
    id: "schnecke",
    title: "Das Schneckenrennen",
    rolle: "schnecke",
    bilder: [
      {
        img: "schnecke-1",
        hintergrund: "morgen",
        mitmachen: {
          frage: "Wer gewinnt wohl? Der Igel oder die Schnecke?",
          hilfe: "Der schnelle Igel? Oder die kleine Schnecke? Was glaubst du?",
          reaktion: "Spannend! Gleich wissen wir es.",
        },
        lesen: "Der Igel und die Schnecke machten ein Wettrennen bis zum großen roten Pilz.",
        skript: [
          { speaker: "igel", text: "Ich bin viel schneller als du!" },
          { speaker: "schnecke", text: "Das werden wir sehen.", kind: true },
        ],
      },
      {
        img: "schnecke-2",
        hintergrund: "regen",
        lesen: "Der Igel rannte los. Doch plötzlich regnete es, und er rollte sich ganz fest zusammen.",
        skript: [
          { speaker: "erzaehlerin", text: "Los! Und dann: Regen." },
          { speaker: "igel", text: "Iiih, nass! Ich bleibe hier." },
        ],
      },
      {
        img: "schnecke-3",
        hintergrund: "regen",
        mitmachen: {
          frage: "Die Schnecke mag Regen. Magst du auch Regen?",
          hilfe: "In Pfützen springen? Oder lieber im Warmen bleiben? Erzähl mal!",
          reaktion: "Oh, schön! Die Schnecke freut sich.",
        },
        lesen: "Die Schnecke mochte den Regen. Sie kroch langsam, aber fröhlich weiter bis zum Pilz.",
        kindLiest: "Langsam ist auch schön!",
        skript: [
          { speaker: "schnecke", text: "Ich mag Regen. Weiter geht's!", kind: true },
          { speaker: "erzaehlerin", text: "Und da ist der Pilz." },
        ],
      },
      {
        img: "schnecke-4",
        hintergrund: "morgen",
        lesen: "Die Schnecke rief den nassen Igel zu sich. Zusammen warteten sie unter dem Pilz auf die Sonne.",
        skript: [
          { speaker: "schnecke", text: "Igel! Komm unter den Pilz!", kind: true },
          { speaker: "igel", text: "Danke! Du hast gewonnen." },
        ],
      },
    ],
    endFrage: "Bist du lieber schnell oder langsam?",
    improv: { frage: "Was sagt die Schnecke jetzt zum Igel?", antwortVon: "igel", antwort: "Du bist eine gute Freundin!" },
  },
];

/** The fixed lines one age group needs from a story, as (speaker, text). */
export function linesFor(st: Story, age: Age): [Speaker, string][] {
  const out: [Speaker, string][] = [];
  for (const b of st.bilder) {
    if (age === "bilder") {
      out.push(["erzaehlerin", b.lesen]);
      if (b.mitmachen) out.push(["erzaehlerin", b.mitmachen.frage], ["erzaehlerin", b.mitmachen.hilfe], ["erzaehlerin", b.mitmachen.reaktion]);
    } else if (age === "lesen") {
      if (b.zusammen) out.push([st.erzaehler ?? "erzaehlerin", b.zusammen.erz], [b.zusammen.stimme ?? "erzaehlerin", b.zusammen.kind]);
      else {
        out.push(["erzaehlerin", b.lesen]);
        if (b.kindLiest) out.push([st.rolle, b.kindLiest]);
      }
    } else {
      // The child's own lines need no recording: the child reads them.
      for (const l of b.skript) if (!l.sfx && !l.kind) out.push([l.speaker, l.text]);
    }
  }
  if (age === "lesen") out.push(["erzaehlerin", st.endFrage]);
  if (age === "theater") out.push(["erzaehlerin", st.improv.frage], [st.improv.antwortVon, st.improv.antwort]);
  return out;
}

const AGES: Age[] = ["bilder", "lesen", "theater"];
/** Every fixed line of a story for all its age groups. */
export function storyLines(st: Story): [Speaker, string][] {
  const seen = new Set<string>();
  return AGES.filter((a) => !st.alter || st.alter.includes(a))
    .flatMap((a) => linesFor(st, a))
    .filter(([sp, t]) => !seen.has(sp + t) && !!seen.add(sp + t));
}

/**
 * A story appears in an age group only when every line it needs there is recorded and every
 * picture is there, so children never hear the robotic browser voice or see an empty page.
 */
const have = new Set(recorded as string[]);
const pics = new Set(pictures as string[]);
export const isRecorded = (sp: Speaker, t: string) => have.has(lineKey(sp, t));
const BY_AGE = Object.fromEntries(
  AGES.map((a) => [
    a,
    ALL_STORIES.filter(
      (st) => (!st.alter || st.alter.includes(a)) && st.bilder.every((b) => pics.has(b.img)) && linesFor(st, a).every(([sp, t]) => isRecorded(sp, t)),
    ),
  ]),
) as Record<Age, Story[]>;
export function storiesFor(age: Age): Story[] {
  return BY_AGE[age];
}
