/**
 * Voice output through ElevenLabs. The key stays on the server. The browser can only play text the
 * server has signed: AI answers that passed every safety check, or pieces of the book's own text.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getBook } from "../src/books";
import type { Book } from "../src/shared/types";

const KEY = process.env.ELEVENLABS_API_KEY ?? "";
export const voiceConfigured = Boolean(KEY);
const SECRET = process.env.TTS_SIGNING_SECRET ?? randomBytes(32).toString("hex");
const LIVE_MODEL = process.env.ELEVENLABS_LIVE_MODEL ?? "eleven_flash_v2_5";
const TOKEN_TTL_MS = 10 * 60 * 1000;

interface Payload {
  b: string; // book
  s: string; // speaker
  t: string; // text
  e: number; // expires
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const mac = (data: string) => createHmac("sha256", SECRET).update(data).digest("base64url");

export function signSpeech(bookId: string, speaker: string, text: string): string | null {
  if (!voiceConfigured) return null;
  const data = b64(JSON.stringify({ b: bookId, s: speaker, t: text, e: Date.now() + TOKEN_TTL_MS } satisfies Payload));
  return `/api/tts/${data}.${mac(data)}`;
}

export function verify(token: string): Payload | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(mac(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    return p.e > Date.now() ? p : null;
  } catch {
    return null;
  }
}

function flat(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** All fixed text of a book: only pieces of these may be spoken through /api/sign. */
function fixedTexts(book: Book): string[] {
  const c = book.companion;
  const out = [
    ...book.pages.flatMap((p) => [p.text, p.question, p.bridge, ...p.script.flatMap((l) => (l.kind === "line" ? [l.text] : [l.prompt]))]),
    ...Object.values(c.welcome),
    c.readFirst, c.readNext, c.theaterStart, c.improvIntro, c.askContinue, c.softCap, c.helpPrefix, c.readRest, c.ending, c.goodbye,
    ...c.praise,
  ];
  return out.map(flat);
}

/** Signs a piece of the book's own text (e.g. the next words when helping a child read). */
export function signBookText(bookId: string, speaker: string, text: string): string | null {
  const book = getBook(bookId);
  if (!book || !book.characters[speaker]) return null;
  const f = flat(text);
  if (!f || f.length > 400) return null;
  // Every sentence of the request must be part of the book's fixed text.
  const parts = text.split(/(?<=[.!?:…])\s+/).map(flat).filter(Boolean);
  const all = fixedTexts(book);
  if (!parts.every((p) => all.some((t) => t.includes(p)))) return null;
  return signSpeech(bookId, speaker, text);
}

// Small in-memory cache so repeated pieces of book text are generated only once.
const cache = new Map<string, Buffer>();

export async function speak(token: string): Promise<Response> {
  const p = verify(token);
  if (!p) return new Response("Ungültiger Link", { status: 403 });
  if (!voiceConfigured) return new Response("Stimme nicht eingerichtet", { status: 503 });
  const book = getBook(p.b);
  const ch = book?.characters[p.s];
  if (!ch) return new Response("Unbekannte Stimme", { status: 404 });
  const key = `${p.s}|${p.t}`;
  const hit = cache.get(key);
  if (hit) return new Response(new Uint8Array(hit), { headers: { "content-type": "audio/mpeg" } });

  const v = ch.voice;
  const upstream = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${v.liveVoiceId ?? v.voiceId}/stream?output_format=mp3_44100_64`,
    {
      method: "POST",
      headers: { "xi-api-key": KEY, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({
        text: p.t,
        model_id: LIVE_MODEL,
        language_code: "de",
        voice_settings: { stability: v.stability, similarity_boost: v.similarity, style: v.style, speed: v.speed },
      }),
      signal: AbortSignal.timeout(15000),
    },
  ).catch(() => null);
  if (!upstream || !upstream.ok || !upstream.body) {
    // e.g. quota used up or a voice the plan does not allow: the browser falls back to its own voice.
    console.error("ElevenLabs:", upstream?.status ?? "keine Verbindung");
    return new Response("Stimme nicht verfügbar", { status: 502 });
  }
  const chunks: Uint8Array[] = [];
  const stream = upstream.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, ctl) {
        chunks.push(chunk);
        ctl.enqueue(chunk);
      },
      flush() {
        if (cache.size > 300) cache.delete(cache.keys().next().value as string);
        cache.set(key, Buffer.concat(chunks));
      },
    }),
  );
  return new Response(stream, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}
