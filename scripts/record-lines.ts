/**
 * Records every fixed line that has no recording yet (ElevenLabs, eleven_multilingual_v2) and
 * updates the audio map of the book. Lines already recorded are skipped, so it is safe to re-run.
 *
 *   ELEVENLABS_API_KEY=… npx tsx scripts/record-lines.ts --dry-run   # only shows what is missing and the cost
 *   ELEVENLABS_API_KEY=… npx tsx scripts/record-lines.ts             # records
 *
 * Cost: about 1 credit per character. Free plan: 10 000 per month.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getBook } from "../src/books";
import { fixedLines } from "./list-lines";

const dry = process.argv.includes("--dry-run");
const key = process.env.ELEVENLABS_API_KEY;
const lines = fixedLines();

const byBook = new Map<string, Record<string, string>>();
const manifestPath = (bookId: string) => `src/books/audio/${bookId}.json`;
const manifest = (bookId: string) => {
  if (!byBook.has(bookId)) byBook.set(bookId, existsSync(manifestPath(bookId)) ? JSON.parse(readFileSync(manifestPath(bookId), "utf8")) : {});
  return byBook.get(bookId)!;
};

const missing = lines.filter((l) => !manifest(l.book)[l.key] || !existsSync(`public/${manifest(l.book)[l.key]}`));
const chars = missing.reduce((a, l) => a + l.text.length, 0);
console.log(`${missing.length} von ${lines.length} Sätzen fehlen noch (${chars} Zeichen ≈ ${chars} Credits).`);
for (const l of missing) console.log(`  ${l.speaker}: ${l.text}`);
if (dry || !missing.length) process.exit(0);
if (!key) {
  console.error("ELEVENLABS_API_KEY fehlt.");
  process.exit(1);
}

for (const l of missing) {
  const book = getBook(l.book)!;
  const v = book.characters[l.speaker].voice;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      text: l.text,
      model_id: "eleven_multilingual_v2",
      language_code: "de",
      voice_settings: { stability: v.stability, similarity_boost: v.similarity, style: v.style, speed: v.speed, use_speaker_boost: true },
    }),
  });
  if (!r.ok) {
    console.error(`Fehler ${r.status} bei „${l.text}“: ${(await r.text()).slice(0, 300)}`);
    if (r.status === 429) await new Promise((res) => setTimeout(res, 60_000));
    continue;
  }
  const dir = `public/audio/${l.book}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${l.key}.mp3`, Buffer.from(await r.arrayBuffer()));
  manifest(l.book)[l.key] = `audio/${l.book}/${l.key}.mp3`;
  writeFileSync(manifestPath(l.book), JSON.stringify(Object.fromEntries(Object.entries(manifest(l.book)).sort()), null, 1) + "\n");
  console.log(`✓ ${l.speaker}: ${l.text}`);
}
