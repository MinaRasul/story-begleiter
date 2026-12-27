import { describe, expect, it } from "vitest";
import { answerKind } from "../reels/src/engine";

describe("Kurzgeschichten: Antwort des Kindes erkennen", () => {
  const cases: [string, string[], string][] = [
    ["weiß nicht", ["mond"], "dunno"],
    ["Ich weiß es nicht", ["mond"], "dunno"],
    ["keine Ahnung", ["mond"], "dunno"],
    ["ähm", ["mond"], "dunno"],
    ["nein", ["mond"], "dunno"],
    ["", ["mond"], "silent"],
    ["der Mond ist weg", ["mond"], "right"],
    ["eine Eule", ["eule", "olli"], "right"],
    ["er weint", ["fest", "weint"], "right"],
    ["Luftballon", ["ballon", "luftballon"], "right"],
    ["die Sterne", ["mond"], "idea"],
    ["ein Hund", ["eule"], "idea"],
  ];
  it.each(cases)("%s", (text, keys, want) => expect(answerKind(text, keys)).toBe(want));
});
