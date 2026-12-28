import { lineKey } from "./key";
import recorded from "./recorded.json";
/**
 * The short stories. One entry per story, 4 pictures each, same pictures for every age.
 * Adding a story = one more entry here + 4 pictures in public/bilder.
 */
export type Speaker = "erzaehlerin" | "fenna" | "olli" | "mond" | "igel" | "schnecke";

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
  /** 7–10: the child reads this sentence aloud (one per story). */
  kindLiest?: string;
  /** 11–12: very short script lines. */
  skript: ScriptLine[];
}

export interface Story {
  id: string;
  title: string;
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
};

export const NAMES: Record<Speaker, string> = {
  erzaehlerin: "Erzählerin",
  fenna: "Fenna",
  olli: "Olli",
  mond: "Mond",
  igel: "Igel",
  schnecke: "Schnecke",
};

export const ALL_STORIES: Story[] = [
  {
    id: "mond",
    title: "Fenna rettet den Mond",
    rolle: "fenna",
    bilder: [
      {
        img: "mond-1",
        hintergrund: "nacht",
        mitmachen: {
          frage: "Fenna will den Mond suchen. Was soll sie mitnehmen?",
          hilfe: "Vielleicht eine Taschenlampe? Oder ihr Kuscheltier? Was meinst du?",
          reaktion: "Oh ja, das nimmt Fenna mit! Los geht es.",
        },
        lesen: "Eines Nachts schaute die kleine Füchsin Fenna zum Himmel hinauf. Der Mond war verschwunden!",
        skript: [
          { speaker: "erzaehlerin", text: "Nacht. Kein Mond." },
          { speaker: "fenna", text: "Wo ist er hin?", kind: true },
        ],
      },
      {
        img: "mond-2",
        hintergrund: "nacht",
        geraeusch: "eule",
        lesen: "Im dunklen Wald saß die Eule Olli auf einem Ast. „Ich weiß, wo der Mond ist“, sagte Olli leise.",
        skript: [
          { speaker: "olli", text: "Huhu! Ich weiß es." },
          { speaker: "fenna", text: "Zeig mir den Weg!", kind: true },
        ],
      },
      {
        img: "mond-3",
        hintergrund: "nacht",
        mitmachen: {
          frage: "Der Mond steckt fest. Wie können sie ihm helfen?",
          hilfe: "Sollen sie ziehen? Oder ganz laut rufen? Sag es mir!",
          reaktion: "Gute Idee! Das probieren sie jetzt.",
        },
        lesen: "Der Mond steckte zwischen den Ästen des höchsten Baumes fest und weinte.",
        kindLiest: "Keine Angst, Mond! Wir helfen dir.",
        skript: [
          { speaker: "mond", text: "Ich stecke fest." },
          { speaker: "fenna", text: "Halt durch, Mond!", kind: true },
        ],
      },
      {
        img: "mond-4",
        hintergrund: "nacht",
        geraeusch: "plopp",
        lesen: "Fenna und Olli zogen und wackelten, bis der Mond frei war. Nun leuchtete er wieder hell.",
        skript: [
          { speaker: "erzaehlerin", text: "Wackel, wackel … Plopp!", sfx: "plopp" },
          { speaker: "mond", text: "Ich bin frei!" },
          { speaker: "fenna", text: "Wir haben es geschafft!", kind: true },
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
        skript: [
          { speaker: "erzaehlerin", text: "Ein Busch. Ein roter Ballon." },
          { speaker: "fenna", text: "Oh! Der ist ja schön!", kind: true },
        ],
      },
      {
        img: "ballon-2",
        hintergrund: "wind",
        geraeusch: "windstoss",
        lesen: "Fenna zog an der Schnur. Da kam ein Windstoß, und der Ballon hob sie hoch in die Luft!",
        skript: [
          { speaker: "erzaehlerin", text: "Ein Windstoß. Hui!", sfx: "windstoss" },
          { speaker: "fenna", text: "Hilfe! Ich fliege!", kind: true },
        ],
      },
      {
        img: "ballon-3",
        hintergrund: "wind",
        mitmachen: {
          frage: "Fenna ist hoch oben. Was soll sie Olli zurufen?",
          hilfe: "Vielleicht: Hilfe? Oder: Hallo, Olli? Ruf mal laut!",
          reaktion: "Olli hat dich gehört! Er hilft ihr.",
        },
        lesen: "Da flog die Eule Olli herbei. „Keine Angst, ich bleibe bei dir!“, rief Olli.",
        kindLiest: "Danke, Olli! Wie komme ich wieder runter?",
        skript: [
          { speaker: "olli", text: "Keine Angst! Ich bin da." },
          { speaker: "fenna", text: "Wie komme ich runter?", kind: true },
        ],
      },
      {
        img: "ballon-4",
        hintergrund: "morgen",
        geraeuschNach: "plumps",
        lesen: "Olli zeigte ihr den Weg, und Fenna landete sanft auf einer bunten Blumenwiese.",
        skript: [
          { speaker: "olli", text: "Langsam. Und jetzt: loslassen!" },
          { speaker: "erzaehlerin", text: "Plumps! Mitten in die Blumen.", sfx: "plumps" },
          { speaker: "fenna", text: "Das war toll! Danke, Olli!", kind: true },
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

/** Every fixed line of a story, as (speaker, text). */
export function storyLines(st: Story): [Speaker, string][] {
  const out: [Speaker, string][] = [];
  for (const b of st.bilder) {
    out.push(["erzaehlerin", b.lesen]);
    if (b.mitmachen) out.push(["erzaehlerin", b.mitmachen.frage], ["erzaehlerin", b.mitmachen.hilfe], ["erzaehlerin", b.mitmachen.reaktion]);
    if (b.kindLiest) out.push([st.rolle, b.kindLiest]);
    for (const l of b.skript) if (!l.sfx) out.push([l.speaker, l.text]);
  }
  out.push(["erzaehlerin", st.endFrage], ["erzaehlerin", st.improv.frage], [st.improv.antwortVon, st.improv.antwort]);
  return out;
}

/**
 * Only stories whose every line is recorded are shown, so children never hear the
 * robotic browser voice. A story appears by itself once its recordings are in.
 */
const have = new Set(recorded as string[]);
export const STORIES = ALL_STORIES.filter((st) => storyLines(st).every(([sp, t]) => have.has(lineKey(sp, t))));
