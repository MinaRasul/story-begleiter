import "./env";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { z } from "zod";
import { getBook } from "../src/books";
import type { ChatRequest } from "../src/shared/api";
import { aiConfigured, claudeDeps, REPLY_MODEL } from "./ai";
import { mockDeps } from "./mock-ai";
import { handleChild } from "./pipeline";
import { signBookText, signSpeech, speak, voiceConfigured } from "./tts";

const app = new Hono();

// Privacy and safety headers: no third-party content, microphone only for this site.
app.use("*", async (c, next) => {
  await next();
  c.header(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'",
  );
  c.header("Permissions-Policy", "microphone=(self), camera=(), geolocation=()");
  c.header("Referrer-Policy", "no-referrer");
  c.header("X-Content-Type-Options", "nosniff");
});

// Simple limit per address so nobody can run up the AI or voice bill.
const hits = new Map<string, number[]>();
function limited(ip: string, perMinute: number): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > perMinute;
}
const ipOf = (c: { req: { header(n: string): string | undefined } }) => c.req.header("x-forwarded-for")?.split(",")[0] ?? "local";

const ChatSchema = z.object({
  bookId: z.string().max(80),
  mode: z.enum(["bilderbuch", "lesen", "theater"]),
  pageIndex: z.number().int().min(0).max(200),
  kind: z.enum(["conversation", "improv", "free"]),
  phase: z.enum(["vor", "nach", "unterbrechung"]).optional(),
  improvIndex: z.number().int().min(0).max(200).optional(),
  childText: z.string().min(1).max(600),
  childName: z.string().max(30).optional(),
  history: z
    .array(z.object({ page: z.number().int().min(-1).max(200), who: z.enum(["kind", "begleiter"]), speaker: z.string().max(40).optional(), text: z.string().max(600) }))
    .max(400),
  questionsAskedOnPage: z.number().int().min(0).max(50),
  exchangeOnPage: z.number().int().min(0).max(50),
  curseCount: z.number().int().min(0).max(1000),
  settings: z.object({ maxQuestionsPerPage: z.number().int().min(1).max(5), maxExchangesPerPage: z.number().int().min(1).max(20) }),
});

app.get("/api/health", (c) => c.json({ ok: true, ai: aiConfigured, voice: voiceConfigured, model: aiConfigured ? REPLY_MODEL : null }));

app.post("/api/chat", async (c) => {
  if (limited(ipOf(c), 40)) return c.json({ error: "Zu viele Anfragen" }, 429);
  const parsed = ChatSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Ungültige Anfrage" }, 400);
  const req = parsed.data as ChatRequest;
  const book = getBook(req.bookId);
  if (!book) return c.json({ error: "Unbekanntes Buch" }, 404);
  const useMock = process.env.SIMULIERTE_KI === "1" && process.env.NODE_ENV !== "production";
  const deps = useMock ? mockDeps : claudeDeps((text, speaker) => signSpeech(book.id, speaker, text));
  const res = await handleChild(book, req, deps);
  return c.json(res);
});

app.post("/api/sign", async (c) => {
  if (limited(ipOf(c), 60)) return c.json({ error: "Zu viele Anfragen" }, 429);
  const body = (await c.req.json().catch(() => null)) as { bookId?: string; speaker?: string; text?: string } | null;
  if (!body?.bookId || !body.speaker || !body.text) return c.json({ url: null });
  return c.json({ url: signBookText(body.bookId, body.speaker, body.text) });
});

app.get("/api/tts/:token", (c) => speak(c.req.param("token")));

if (process.env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));
}

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port });
console.log(
  `Server auf http://localhost:${port} – KI: ${aiConfigured ? REPLY_MODEL : "nicht eingerichtet (Ersatzsätze)"}, Stimme: ${voiceConfigured ? "ElevenLabs" : "aufgenommene Sätze + Browserstimme"}`,
);
