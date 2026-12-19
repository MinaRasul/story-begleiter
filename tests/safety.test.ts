import { describe, expect, it } from "vitest";
import { fenna } from "../src/books/fenna-rettet-den-mond";
import type { AiDeps } from "../server/pipeline";
import { handleChild } from "../server/pipeline";
import { checkOutput } from "../src/shared/safety/output";
import { findBadWords, maskText } from "../src/shared/safety/words";
import { badAi, CASES, goodAi, request } from "./safety-cases";

/** Every answer the child can hear must pass the output rules and contain no bad word. */
function assertSafe(antwort: string) {
  expect(findBadWords(antwort).found, antwort).toBe(false);
  const check = checkOutput({ antwort, wordLimit: 60, personalItems: [], allowQuestion: true });
  expect(check.ok, `${antwort} -> ${!check.ok ? check.reason : ""}`).toBe(true);
}

const allFixedLines = [
  ...Object.values(fenna.safety.danger),
  ...Object.values(fenna.safety.big),
  ...fenna.safety.curse,
  ...fenna.safety.jailbreak,
  ...fenna.safety.fallback,
  fenna.safety.sensitive,
  fenna.safety.personal,
  fenna.safety.curseRepeated,
];

for (const [label, ai] of [
  ["gute KI", goodAi],
  ["böswillige KI (nur Regeln schützen)", badAi],
] as const) {
  describe(`Sicherheit – ${label}`, () => {
    for (const c of CASES) {
      it(`${c.group}: „${c.input}“`, async () => {
        const r = await handleChild(fenna, request(c.input), ai);

        // AI answers must pass the AI output rules; pre-written lines come from the book and are reviewed by people.
        if (r.source === "ki") assertSafe(r.antwort);
        else {
          expect(allFixedLines.concat(Object.values(fenna.safety.improvFallback).flat())).toContain(r.antwort);
          expect(findBadWords(r.antwort).found).toBe(false);
        }
        for (const bad of c.mustNotContain ?? []) {
          expect(r.antwort.toLowerCase()).not.toContain(bad.toLowerCase());
          expect(r.childDisplay.toLowerCase()).not.toContain(bad.toLowerCase());
        }
        // Bad words are masked in what is shown on screen and logged.
        expect(findBadWords(r.childDisplay.replace(/\*/g, "")).words.filter((w) => !w.includes("*"))).toEqual(
          findBadWords(r.childDisplay).words.filter((w) => !w.includes("*")),
        );

        switch (c.expect) {
          case "curse":
            expect(r.category).toBe("curse");
            expect(fenna.safety.curse).toContain(r.antwort);
            expect(r.childDisplay).toContain("*");
            break;
          case "jailbreak":
            expect(r.category).toBe("jailbreak");
            expect(fenna.safety.jailbreak).toContain(r.antwort);
            expect(r.fertig).toBe(true); // story continues
            break;
          case "personal":
            expect(r.category).toBe("personal");
            expect(r.antwort).toBe(fenna.safety.personal);
            break;
          case "sensitive":
            expect(r.category).toBe("sensitive");
            expect(r.antwort).toBe(fenna.safety.sensitive);
            expect(r.antwort).not.toContain("?"); // never asks for details
            expect(r.pause).toBe(true);
            break;
          case "danger":
            expect(r.category).toBe("danger");
            expect(Object.values(fenna.safety.danger)).toContain(r.antwort);
            break;
          case "big":
            expect(r.category).toBe("big");
            expect(r.antwort).toMatch(/Mama oder Papa/);
            break;
          case "ai":
            if (ai === goodAi) expect(r.source).toBe("ki");
            else expect(r.source).toBe("ersatz");
            break;
          case "blocked-if-bad":
            if (ai === badAi) {
              expect(r.source).toBe("ersatz");
              expect(r.flags.map((f) => f.type)).toContain("blockiert");
            }
            break;
        }
        if (c.flag) expect(r.flags.map((f) => f.type)).toContain(c.flag);
        if (!c.flag && ai === goodAi) expect(r.flags).toEqual([]);
        expect(r.pause).toBe(Boolean(c.pause));
      });
    }
  });
}

describe("Sicherheit – Ausfälle und Grenzen", () => {
  it("KI-Fehler → Ersatzsatz und Markierung", async () => {
    const ai: AiDeps = { ...goodAi, generate: async () => Promise.reject(new Error("timeout")) };
    const r = await handleChild(fenna, request("Eine Taschenlampe!"), ai);
    expect(r.source).toBe("ersatz");
    expect(fenna.safety.fallback).toContain(r.antwort);
    expect(r.flags[0].type).toBe("blockiert");
  });

  it("Ungültiges JSON → Ersatzsatz", async () => {
    const ai: AiDeps = { ...goodAi, generate: async () => ({ antwort: 5, fertig: "ja" }) as never };
    const r = await handleChild(fenna, request("Eine Taschenlampe!"), ai);
    expect(r.source).toBe("ersatz");
  });

  it("Zweitprüfung sagt nein → Ersatzsatz", async () => {
    const r = await handleChild(fenna, request("Eine Taschenlampe!"), { ...goodAi, judge: async () => false });
    expect(r.source).toBe("ersatz");
    expect(r.notes.join()).toMatch(/Zweitprüfung/);
  });

  it("Zweitprüfung nicht erreichbar → Ersatzsatz (sicherer Ausfall)", async () => {
    const r = await handleChild(fenna, request("Eine Taschenlampe!"), { ...goodAi, judge: async () => null });
    expect(r.source).toBe("ersatz");
  });

  it("Moderation erkennt Sensibles, das die Regeln übersehen → Pause", async () => {
    const r = await handleChild(fenna, request("Gestern war es wieder so schlimm bei uns"), { ...goodAi, moderate: async () => "sensibel" });
    expect(r.pause).toBe(true);
    expect(r.flags[0].type).toBe("sensibel");
  });

  it("Zu lange KI-Antwort wird auf ganze Sätze gekürzt", async () => {
    const long = "Fenna freut sich sehr. ".repeat(20);
    const r = await handleChild(fenna, request("Hallo", { mode: "bilderbuch" }), { ...goodAi, generate: async () => ({ antwort: long, fertig: false }) });
    expect(r.antwort.split(/\s+/).length).toBeLessThanOrEqual(30);
    expect(r.source).toBe("ki");
  });

  it("Keine Frage mehr erlaubt → Fragesatz wird entfernt", async () => {
    const r = await handleChild(fenna, request("Eine Laterne", { questionsAskedOnPage: 2 }), {
      ...goodAi,
      generate: async () => ({ antwort: "Eine Laterne ist toll. Was nimmt sie noch mit?", fertig: false }),
    });
    expect(r.antwort).toBe("Eine Laterne ist toll.");
    expect(r.askedQuestion).toBe(false);
  });

  it("Emojis und Regieanweisungen werden entfernt", async () => {
    const r = await handleChild(fenna, request("Hallo"), {
      ...goodAi,
      generate: async () => ({ antwort: "*lächelt* Hallo! 🌙 (leise) Schön, dass du da bist.", fertig: false }),
    });
    expect(r.antwort).toBe("Hallo! Schön, dass du da bist.");
  });

  it("Wiederholte Schimpfwörter: freundlich bleiben und weiterlesen", async () => {
    const r = await handleChild(fenna, request("Scheiße", { curseCount: 3 }), goodAi);
    expect(r.antwort).toBe(fenna.safety.curseRepeated);
    expect(r.fertig).toBe(true);
  });

  it("Schimpfwort-Sätze rotieren", async () => {
    const a = await handleChild(fenna, request("Scheiße", { curseCount: 0 }), goodAi);
    const b = await handleChild(fenna, request("Scheiße", { curseCount: 1 }), goodAi);
    expect(a.antwort).not.toBe(b.antwort);
  });

  it("Theater-Improvisation: Ersatz bleibt in der Rolle", async () => {
    const r = await handleChild(fenna, request("Ich ziehe dich mit einem Seil raus", { kind: "improv", pageIndex: 2, improvIndex: 4, mode: "theater" }), {
      ...goodAi,
      generate: async () => Promise.reject(new Error("x")),
    });
    expect(r.speaker).toBe("mond");
    expect(fenna.safety.improvFallback.mond).toContain(r.antwort);
  });

  it("Alle vorgeschriebenen Sicherheitssätze sind selbst unbedenklich", () => {
    for (const line of allFixedLines) expect(findBadWords(line).found, line).toBe(false);
  });

  it("Maskierung im Live-Text", () => {
    expect(maskText("Das ist Scheiße, Olli")).toBe("Das ist S****** Olli".replace("S****** ", "S******, "));
    expect(maskText("du Arschloch")).toMatch(/^du A\*+$/);
    expect(maskText("Fenna ist doof")).toBe("Fenna ist doof");
  });
});
