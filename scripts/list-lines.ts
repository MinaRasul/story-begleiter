/** Lists every fixed line of every book (who says what), with its audio key. Used to record them. */
import { BOOKS } from "../src/books";
import { audioKey } from "../src/shared/audioKey";

export function fixedLines() {
  const out: { book: string; speaker: string; text: string; key: string }[] = [];
  for (const b of BOOKS) {
    const seen = new Set<string>();
    const add = (speaker: string, text: string) => {
      const key = audioKey(speaker, text);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ book: b.id, speaker, text, key });
    };
    const n = b.narrator;
    for (const p of b.pages) {
      p.narration.forEach((s) => add(s.speaker, s.text));
      add(n, p.question);
      add(n, p.bridge);
      if (p.readTogetherAnswer) add(p.readTogetherAnswer.speaker, p.readTogetherAnswer.text);
      for (const l of p.script) {
        if (l.kind === "line" && l.speaker !== b.childRole) add(l.speaker, l.text);
        if (l.kind === "improv") add(n, l.prompt);
      }
    }
    const c = b.companion;
    Object.values(c.welcome).forEach((t) => add(n, t));
    [c.chatWelcome, c.chatInvite, c.resume, c.afterEnd, c.farewell, ...c.thinking, c.readFirst, c.readNext, c.theaterStart, c.improvIntro, c.askContinue, c.softCap, c.helpPrefix, c.readRest, c.ending, c.goodbye, ...c.praise].forEach((t) => add(n, t));
    const s = b.safety;
    [...s.curse, s.curseRepeated, ...s.jailbreak, s.sensitive, ...Object.values(s.danger), ...Object.values(s.big), s.personal, ...s.fallback].forEach((t) => add(n, t));
    for (const [who, list] of Object.entries(s.improvFallback)) list.forEach((t) => add(who, t));
  }
  return out;
}

if (process.argv[1]?.includes("list-lines")) {
  const lines = fixedLines();
  if (process.argv.includes("--json")) console.log(JSON.stringify(lines, null, 1));
  else {
    for (const l of lines) console.log(`${l.key}\t${l.text.length}\t${l.text}`);
    console.log(`\n${lines.length} Zeilen, ${lines.reduce((a, l) => a + l.text.length, 0)} Zeichen`);
  }
}
