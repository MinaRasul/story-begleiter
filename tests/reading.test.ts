import { describe, expect, it } from "vitest";
import { fenna } from "../src/books/fenna-rettet-den-mond";
import { isChildQuestion, isContinueIntent, readProgress } from "../src/shared/conversation";
import { readTogether } from "../src/shared/types";

describe("Lesen – unscharfer Vergleich", () => {
  const line = "Ich bin's, Fenna. Hast du den Mond gesehen?";
  it("ganz gelesen", () => expect(readProgress(line, "ich bins fenna hast du den mond gesehen").ratio).toBe(1));
  it("Erkennungsfehler werden toleriert", () => {
    expect(readProgress(line, "ich bin's fena hast du den mund gesehn").ratio).toBeGreaterThanOrEqual(0.65);
  });
  it("halb gelesen reicht nicht", () => expect(readProgress(line, "ich bins fenna").ratio).toBeLessThan(0.65));
  it("nächstes Wort für die Hilfe", () => expect(readProgress(line, "ich bins fenna").nextIndex).toBe(3));
  it("Zahlen von der Spracherkennung", () => expect(readProgress("Eins … zwei … drei … jetzt!", "1 2 3 jetzt").ratio).toBe(1));
  it("übersprungene Wörter", () => {
    expect(readProgress("Dann müssen wir ihm helfen. Zeigst du mir den Weg?", "dann müssen wir helfen zeigst du mir den weg").ratio).toBeGreaterThan(0.85);
  });
});

describe("Gespräch – Weiter-Erkennung", () => {
  for (const t of ["weiter", "Weiter!", "nächste Seite", "und dann?", "fertig", "Weiterlesen bitte"]) {
    it(`„${t}“ blättert um`, () => expect(isContinueIntent(t)).toBe(true));
  }
  it("„Fenna soll weiter durch den dunklen Wald laufen“ ist keine Weiter-Bitte", () =>
    expect(isContinueIntent("Fenna soll weiter durch den dunklen Wald laufen")).toBe(false));
  it("„Ja“ nach „Sollen wir weiterlesen?“", () => {
    expect(isContinueIntent("ja", true)).toBe(true);
    expect(isContinueIntent("ja", false)).toBe(false);
  });
  it("eigene Fragen des Kindes", () => {
    expect(isChildQuestion("Warum ist der Mond weg")).toBe(true);
    expect(isChildQuestion("Eine Taschenlampe")).toBe(false);
  });
});

describe("Buchdaten", () => {
  it("Zusammen lesen: jede Seite hat einen Fenna-Satz und eine Antwort", () => {
    for (const p of fenna.pages) expect(readTogether(fenna, p), p.text).not.toBeNull();
    expect(readTogether(fenna, fenna.pages[1])).toEqual({
      childLine: "Ich bin's, Fenna. Hast du den Mond gesehen?",
      answer: { speaker: "olli", text: "Gesehen nicht, aber gehört. Er weint oben im höchsten Baum." },
    });
  });
  it("alle Sprecher existieren", () => {
    for (const p of fenna.pages) {
      for (const s of p.narration) expect(fenna.characters[s.speaker]).toBeTruthy();
      for (const l of p.script) expect(fenna.characters[l.kind === "line" ? l.speaker : l.reactor]).toBeTruthy();
    }
  });
});

describe("reading display", () => {
  it("displayed words line up with the words the matcher compares, for every line the child reads", async () => {
    const { displayWords, lineWords } = await import("../src/shared/conversation");
    const { BOOKS } = await import("../src/books");
    for (const book of BOOKS)
      for (const page of book.pages)
        for (const l of page.script)
          if (l.kind === "line" && l.speaker === book.childRole) expect(displayWords(l.text).length, l.text).toBe(lineWords(l.text).length);
  });
});
