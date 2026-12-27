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
        frage: "Schau mal! Was fehlt am Himmel?",
        lesen: "Eines Nachts schaute die kleine Füchsin Fenna zum Himmel hinauf. Der Mond war verschwunden!",
        skript: [
          { speaker: "erzaehlerin", text: "Nacht. Kein Mond." },
          { speaker: "fenna", text: "Wo ist er hin?", kind: true },
        ],
      },
      {
        img: "mond-2",
        frage: "Wen trifft Fenna da?",
        lesen: "Im dunklen Wald saß die Eule Olli auf einem Ast. „Ich weiß, wo der Mond ist“, sagte Olli leise.",
        skript: [
          { speaker: "olli", text: "Huhu! Ich weiß es." },
          { speaker: "fenna", text: "Zeig mir den Weg!", kind: true },
        ],
      },
      {
        img: "mond-3",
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
    title: "Olli und der rote Ballon",
    rolle: "fenna",
    bilder: [
      {
        img: "ballon-1",
        frage: "Was hat Olli da gefunden?",
        lesen: "Am Morgen fand die Eule Olli einen roten Ballon, der an einem Ast hing.",
        skript: [
          { speaker: "olli", text: "Ein roter Ballon!" },
          { speaker: "erzaehlerin", text: "Olli zieht. Und hebt ab." },
        ],
      },
      {
        img: "ballon-2",
        frage: "Huch! Was passiert mit Olli?",
        lesen: "Olli hielt die Schnur fest, und plötzlich flog er mit dem Ballon nach oben.",
        skript: [
          { speaker: "olli", text: "Hilfe! Ich fliege!" },
          { speaker: "fenna", text: "Olli! Halt dich fest!", kind: true },
        ],
      },
      {
        img: "ballon-3",
        frage: "Wer winkt da unten?",
        lesen: "Unten im Wald winkte Fenna und rief: „Olli, wohin fliegst du denn?“",
        kindLiest: "Olli, wohin fliegst du denn?",
        skript: [
          { speaker: "olli", text: "Das ist toll hier oben!" },
          { speaker: "fenna", text: "Ich will auch fliegen!", kind: true },
        ],
      },
      {
        img: "ballon-4",
        frage: "Wo landet Olli?",
        lesen: "Der Ballon landete sanft auf einer Blumenwiese, und die Freunde lachten zusammen.",
        skript: [
          { speaker: "erzaehlerin", text: "Sanft. Ganz sanft. Landung." },
          { speaker: "fenna", text: "Nächstes Mal fliege ich mit!", kind: true },
        ],
      },
    ],
    endFrage: "Wohin würdest du mit einem Ballon fliegen?",
    improv: { frage: "Was ruft Fenna zu Olli?", antwortVon: "olli", antwort: "Huhu! Gute Idee, Fenna!" },
  },
  {
    id: "schnecke",
    title: "Das Schneckenrennen",
    rolle: "schnecke",
    bilder: [
      {
        img: "schnecke-1",
        frage: "Wer steht da am Start?",
        lesen: "Die Schnecke und der Igel wollten wissen, wer schneller zum großen Pilz kommt.",
        skript: [
          { speaker: "igel", text: "Ich bin schneller!" },
          { speaker: "schnecke", text: "Wir werden sehen.", kind: true },
        ],
      },
      {
        img: "schnecke-2",
        frage: "Oh, was passiert jetzt?",
        lesen: "Doch plötzlich fing es an zu regnen, und der Igel rollte sich ganz fest ein.",
        skript: [
          { speaker: "erzaehlerin", text: "Los! Und dann: Regen." },
          { speaker: "igel", text: "Iiih, nass!" },
        ],
      },
      {
        img: "schnecke-3",
        frage: "Wer kommt weiter?",
        lesen: "Die Schnecke mochte den Regen und kroch langsam, aber fröhlich weiter.",
        kindLiest: "Langsam ist auch schön!",
        skript: [{ speaker: "schnecke", text: "Ich mag Regen. Weiter geht's!", kind: true }],
      },
      {
        img: "schnecke-4",
        frage: "Wie geht das Rennen aus?",
        lesen: "Am Pilz warteten beide zusammen, bis die Sonne wieder schien.",
        skript: [
          { speaker: "igel", text: "Du hast gewonnen." },
          { speaker: "schnecke", text: "Komm unter meinen Pilz!", kind: true },
        ],
      },
    ],
    endFrage: "Bist du lieber schnell oder langsam?",
    improv: { frage: "Was sagt die Schnecke zum Igel?", antwortVon: "igel", antwort: "Danke, liebe Schnecke!" },
  },
];
