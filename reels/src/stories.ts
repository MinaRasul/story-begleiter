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
}

export interface Picture {
  img: string;
  /** 4–6: one very short question about the picture. */
  frage: string;
  /** 4–6: words that show the child understood the picture (a match gets "Ja, genau!"). */
  stichworte: string[];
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

export const STORIES: Story[] = [
  {
    id: "mond",
    title: "Fenna rettet den Mond",
    rolle: "fenna",
    bilder: [
      {
        img: "mond-1",
        stichworte: ["mond"],
        frage: "Schau mal! Was fehlt am Himmel?",
        lesen: "Eines Nachts schaute die kleine Füchsin Fenna zum Himmel hinauf. Der Mond war verschwunden!",
        skript: [
          { speaker: "erzaehlerin", text: "Nacht. Kein Mond." },
          { speaker: "fenna", text: "Wo ist er hin?", kind: true },
        ],
      },
      {
        img: "mond-2",
        stichworte: ["eule", "olli", "vogel", "uhu"],
        frage: "Wen trifft Fenna da?",
        lesen: "Im dunklen Wald saß die Eule Olli auf einem Ast. „Ich weiß, wo der Mond ist“, sagte Olli leise.",
        skript: [
          { speaker: "olli", text: "Huhu! Ich weiß es." },
          { speaker: "fenna", text: "Zeig mir den Weg!", kind: true },
        ],
      },
      {
        img: "mond-3",
        stichworte: ["fest", "baum", "weint", "traurig", "ast", "äste", "klemmt", "hängt"],
        frage: "Oh! Was ist mit dem Mond passiert?",
        lesen: "Der Mond steckte zwischen den Ästen des höchsten Baumes fest und weinte.",
        kindLiest: "Keine Angst, Mond! Wir helfen dir.",
        skript: [
          { speaker: "mond", text: "Ich stecke fest." },
          { speaker: "fenna", text: "Halt durch, Mond!", kind: true },
        ],
      },
      {
        img: "mond-4",
        stichworte: ["frei", "hell", "raus", "leucht", "geschafft", "fliegt", "himmel"],
        frage: "Wie geht es aus?",
        lesen: "Fenna und Olli zogen und wackelten, bis der Mond frei war. Nun leuchtete er wieder hell.",
        skript: [
          { speaker: "erzaehlerin", text: "Wackel. Wackel. Plopp!" },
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
        stichworte: ["ballon", "luftballon"],
        frage: "Was hat Fenna da gefunden?",
        lesen: "Am Morgen fand die kleine Füchsin Fenna einen roten Ballon, der im Busch festhing.",
        skript: [
          { speaker: "erzaehlerin", text: "Ein Busch. Ein roter Ballon." },
          { speaker: "fenna", text: "Oh! Der ist ja schön!", kind: true },
        ],
      },
      {
        img: "ballon-2",
        stichworte: ["fliegt", "flieg", "luft", "hoch", "wind", "weg"],
        frage: "Huch! Was passiert mit Fenna?",
        lesen: "Fenna zog an der Schnur. Da kam ein Windstoß, und der Ballon hob sie hoch in die Luft!",
        skript: [
          { speaker: "erzaehlerin", text: "Ein Windstoß. Hui!" },
          { speaker: "fenna", text: "Hilfe! Ich fliege!", kind: true },
        ],
      },
      {
        img: "ballon-3",
        stichworte: ["olli", "eule", "vogel", "uhu"],
        frage: "Wer kommt Fenna helfen?",
        lesen: "Da flog die Eule Olli herbei. „Keine Angst, ich bleibe bei dir!“, rief Olli.",
        kindLiest: "Danke, Olli! Wie komme ich wieder runter?",
        skript: [
          { speaker: "olli", text: "Keine Angst! Ich bin da." },
          { speaker: "fenna", text: "Wie komme ich runter?", kind: true },
        ],
      },
      {
        img: "ballon-4",
        stichworte: ["wiese", "blumen", "unten", "landet", "boden", "runter"],
        frage: "Wo landet Fenna?",
        lesen: "Olli zeigte ihr den Weg, und Fenna landete sanft auf einer bunten Blumenwiese.",
        skript: [
          { speaker: "olli", text: "Langsam. Und jetzt: loslassen!" },
          { speaker: "erzaehlerin", text: "Plumps. Mitten in die Blumen." },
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
        stichworte: ["igel", "schnecke", "rennen"],
        frage: "Wer steht da am Start?",
        lesen: "Der Igel und die Schnecke machten ein Wettrennen bis zum großen roten Pilz.",
        skript: [
          { speaker: "igel", text: "Ich bin viel schneller als du!" },
          { speaker: "schnecke", text: "Das werden wir sehen.", kind: true },
        ],
      },
      {
        img: "schnecke-2",
        stichworte: ["regen", "regnet", "nass", "rollt", "kugel"],
        frage: "Oh! Was passiert jetzt?",
        lesen: "Der Igel rannte los. Doch plötzlich regnete es, und er rollte sich ganz fest zusammen.",
        skript: [
          { speaker: "erzaehlerin", text: "Los! Und dann: Regen." },
          { speaker: "igel", text: "Iiih, nass! Ich bleibe hier." },
        ],
      },
      {
        img: "schnecke-3",
        stichworte: ["schnecke"],
        frage: "Wer kommt weiter?",
        lesen: "Die Schnecke mochte den Regen. Sie kroch langsam, aber fröhlich weiter bis zum Pilz.",
        kindLiest: "Langsam ist auch schön!",
        skript: [
          { speaker: "schnecke", text: "Ich mag Regen. Weiter geht's!", kind: true },
          { speaker: "erzaehlerin", text: "Und da ist der Pilz." },
        ],
      },
      {
        img: "schnecke-4",
        stichworte: ["igel", "schnecke", "beide", "zusammen", "pilz"],
        frage: "Wer sitzt da unter dem Pilz?",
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
