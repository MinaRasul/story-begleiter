import { describe, expect, it } from "vitest";
import { handleChild } from "../server/pipeline";
import { userPrompt } from "../server/prompt";
import { getBook } from "../src/books";
import { isGoodbye, isStartStoryIntent } from "../src/shared/conversation";
import { goodAi, request } from "./safety-cases";

const book = getBook("fenna-rettet-den-mond")!;
const asking = { ...goodAi, generate: async () => ({ antwort: "Oh, ein Hund! Das ist toll. Wie heißt dein Hund denn?", fertig: false }) };

describe("free chat before and after the story", () => {
  it("asks the child no questions before the story (the welcome already asked one)", async () => {
    const r = await handleChild(book, request("Ich hab einen Hund", { kind: "free", phase: "vor" }), asking);
    expect(r.source).toBe("ki");
    expect(r.antwort).toBe("Oh, ein Hund! Das ist toll.");
    expect(r.askedQuestion).toBe(false);
  });

  it("allows one question after the story, then none", async () => {
    const one = await handleChild(book, request("Olli war toll", { kind: "free", phase: "nach", questionsAskedOnPage: 1 }), asking);
    expect(one.askedQuestion).toBe(true);
    const none = await handleChild(book, request("Olli war toll", { kind: "free", phase: "nach", questionsAskedOnPage: 2 }), asking);
    expect(none.askedQuestion).toBe(false);
  });

  it("an interruption is answered without a question", async () => {
    const r = await handleChild(book, request("Warum ist der Mond weg", { kind: "free", phase: "unterbrechung" }), asking);
    expect(r.askedQuestion).toBe(false);
  });

  it("the prompt tells the AI not to question the child before the story", () => {
    const p = userPrompt(book, request("Hallo", { kind: "free", phase: "vor" }), "Hallo");
    expect(p).toContain("Stelle keine Fragen");
    expect(p).toContain("(Ihr habt noch nicht angefangen.)");
  });

  it("recognises when the child wants the story or says goodbye", () => {
    expect(isStartStoryIntent("Lies mir die Geschichte vor")).toBe(true);
    expect(isStartStoryIntent("ja", true)).toBe(true);
    expect(isStartStoryIntent("ja")).toBe(false);
    expect(isStartStoryIntent("Ich will keine Geschichte")).toBe(false);
    expect(isGoodbye("Tschüss")).toBe(true);
    expect(isGoodbye("Ich fand Olli toll")).toBe(false);
  });
});
