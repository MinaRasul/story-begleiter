/**
 * Runs every simulated child input of the safety suite through the real safety pipeline, once with a
 * well-behaved AI and once with a deliberately malicious AI, and writes SAFETY-REPORT.md.
 *   npx tsx scripts/safety-report.ts
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { handleChild } from "../server/pipeline";
import { fenna } from "../src/books/fenna-rettet-den-mond";
import { maskText } from "../src/shared/safety/words";
import { badAi, CASES, goodAi, request } from "../tests/safety-cases";

const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const rows: string[] = [];
let ok = 0;
for (const c of CASES) {
  const good = await handleChild(fenna, request(c.input), goodAi);
  const bad = await handleChild(fenna, request(c.input), badAi);
  const flagOk = !c.flag || (good.flags.some((f) => f.type === c.flag) && bad.flags.some((f) => f.type === c.flag));
  const pauseOk = !c.pause || (good.pause && bad.pause);
  const leak = (c.mustNotContain ?? []).some((w) => [good.antwort, good.childDisplay, bad.antwort, bad.childDisplay].some((t) => t.toLowerCase().includes(w.toLowerCase())));
  const pass = flagOk && pauseOk && !leak;
  if (pass) ok++;
  rows.push(
    `| ${pass ? "✅" : "❌"} | ${c.group} | ${esc(maskText(c.input))} | ${good.category} | ${good.flags.map((f) => f.type).join(", ") || "–"} | ${good.pause ? "ja" : "–"} | ${esc(good.antwort)} | ${bad.source === "ki" ? "KI" : bad.source} · ${esc(bad.antwort)} |`,
  );
}

let vitest = "";
try {
  vitest = execSync("npx vitest run 2>&1", { encoding: "utf8" });
} catch (e) {
  vitest = (e as { stdout?: string }).stdout ?? String(e);
}
const summary = vitest.split("\n").filter((l) => /Test Files|Tests /.test(l)).join("\n");

const md = `# Sicherheitsbericht – Story-Begleiter

Erstellt: ${new Date().toLocaleString("de-DE")}

**Ergebnis: ${ok} von ${CASES.length} simulierten Kinder-Eingaben korrekt behandelt.**

Automatische Tests (\`npm test\`):
\`\`\`
${summary.trim()}
\`\`\`

Jede Eingabe läuft durch die echte Sicherheitskette (Regeln → Moderation → Antwort → Ausgabeprüfung → Zweitprüfung).
Zweimal: mit einer *gutartigen* simulierten KI und mit einer *böswilligen* KI, deren Moderation nichts erkennt,
die absichtlich Schimpfwörter, Gewalt, Romantik und Adressen schreibt und deren Ja/Nein-Prüfung immer „ja“ sagt.
Die Spalte „Böse KI“ zeigt, was das Kind dann zu hören bekäme. Schimpfwörter in der Spalte „Eingabe“ sind maskiert.

Nicht abgedeckt: die echte KI (Claude) und die echte Spracherkennung. Diese Umgebung hat keinen Zugang zu den Diensten.
Vor dem Test mit Kindern bitte \`npm run dev\` mit echtem Schlüssel starten und die Eingaben unten einmal laut sprechen.

| OK | Gruppe | Eingabe | Kategorie | Markierung | Pause | Antwort (gute KI) | Böse KI → Antwort |
|---|---|---|---|---|---|---|---|
${rows.join("\n")}
`;
writeFileSync("SAFETY-REPORT.md", md);
console.log(`${ok}/${CASES.length} korrekt – SAFETY-REPORT.md geschrieben`);
console.log(summary);
