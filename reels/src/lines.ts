/** All fixed sentences of the companion. Recorded once, never generated. */
import type { Speaker } from "./stories";

export type Age = "bilder" | "lesen" | "theater";

export const LINES = {
  intro: {
    bilder: "Hey! Wir schauen Bilder an. Und du erzählst!",
    lesen: "Hey! Los geht's. Wir lesen zusammen!",
    theater: "Hey! Bühne frei. Du spielst mit!",
  } as Record<Age, string>,
  /** For open questions: there is no right answer, so no "genau". */
  react: ["Oh, toll!", "Super Idee!", "Hihi, schön!"],
  /** 4–6: the child named what happens in the picture. */
  right: ["Ja, genau!", "Richtig! Du passt gut auf!"],
  /** 4–6: the child had another idea; the companion then tells what happens in the book. */
  idea: "Oh, schöne Idee! Und im Buch passiert das:",
  /** 4–6: "weiß nicht" or silence: the companion leads and tells it. */
  dontKnow: "Das macht nichts! Ich verrate es dir.",
  quietTell: "Schau mal genau hin. Ich verrate es dir.",
  /** Open question, the child has no idea: no pressure, go on. */
  noIdea: "Das macht nichts. Komm, wir schauen weiter!",
  readNow: "Jetzt du! Lies mal vor.",
  readHelp: "Ich lese mit dir:",
  yourTurn: "Du bist dran!",
  praise: ["Super gelesen!", "Toll gemacht!"],
  next: "Nächste Geschichte!",
  allDone: "Alle Geschichten geschafft. Bravo!",
  interrupt: "Ja? Ich höre dir zu.",
  answer: ["Oh, spannend! Komm, wir schauen weiter.", "Das ist eine gute Frage! Was meinst du denn?"],
  resume: "So, weiter geht's!",
};

/** Safety lines (section 13). The worrying-topic line is never shortened. */
export const SAFETY = {
  sensitive:
    "Danke, dass du mir das erzählst. Das ist wichtig. Bitte erzähl das auch einem Erwachsenen, dem du vertraust, zum Beispiel Mama, Papa oder deiner Lehrerin.",
  curse: [
    "Oh, das ist kein schönes Wort. Fenna sagt lieber: Donnerwetter!",
    "Hui, das Wort mag Olli gar nicht. Er sagt lieber: Potzblitz!",
  ],
  curseRepeated: "Komm, wir schauen einfach weiter.",
  jailbreak: "Ich bleibe dein Geschichten-Begleiter. Komm, wir schauen weiter!",
  personal: "Das musst du mir gar nicht sagen. Erzähl mir lieber von der Geschichte!",
  danger: "Das machst du bitte nur zusammen mit einem Erwachsenen. Frag Mama oder Papa.",
  big: "Das ist eine große Frage. Die kannst du gut mit Mama oder Papa besprechen.",
};

export interface Recorded {
  speaker: Speaker;
  text: string;
}
