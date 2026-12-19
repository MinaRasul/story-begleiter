/**
 * Session log for the parent/test area. Stored only on this device (localStorage).
 * Microphone audio is never stored – only the text, with bad words masked and personal data removed.
 */
import { FLAG_TEXT, type FlagType } from "../shared/api";
import type { Mode } from "../shared/types";

export type PageEnd = "Kind" | "Stille" | "Obergrenze" | "Skript" | "Pause";

export interface LogEntry {
  t: number;
  page: number;
  kind: "begleiter" | "kind" | "info" | "flag";
  speaker?: string;
  text: string;
  /** Child asked a question of their own. */
  question?: boolean;
  /** Reading: share of words recognised and helps given. */
  reading?: { line: string; accuracy: number; helps: number };
  flag?: FlagType;
}

export interface PageRecord {
  page: number;
  start: number;
  end?: number;
  endedBy?: PageEnd;
}

export interface Session {
  id: string;
  start: number;
  end?: number;
  bookId: string;
  bookTitle: string;
  mode: Mode;
  childName?: string;
  entries: LogEntry[];
  pages: PageRecord[];
}

const KEY = "sb.sessions";

export function loadSessions(): Session[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Session[];
  } catch {
    return [];
  }
}

function save(all: Session[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all.slice(-100)));
  } catch {
    // storage full: drop the oldest half
    localStorage.setItem(KEY, JSON.stringify(all.slice(-20)));
  }
}

export function deleteAllData() {
  localStorage.removeItem(KEY);
  localStorage.removeItem("sb.childName");
}

export class SessionLog {
  s: Session;
  constructor(bookId: string, bookTitle: string, mode: Mode, childName?: string) {
    this.s = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      start: Date.now(),
      bookId,
      bookTitle,
      mode,
      childName,
      entries: [],
      pages: [],
    };
    this.persist();
  }
  private persist() {
    const all = loadSessions().filter((x) => x.id !== this.s.id);
    all.push(this.s);
    save(all);
  }
  add(e: Omit<LogEntry, "t">) {
    this.s.entries.push({ t: Date.now(), ...e });
    this.persist();
  }
  flag(page: number, type: FlagType, detail?: string) {
    this.add({ page, kind: "flag", flag: type, text: detail ? `${FLAG_TEXT[type]}: ${detail}` : FLAG_TEXT[type] });
  }
  pageStart(page: number) {
    this.s.pages.push({ page, start: Date.now() });
    this.persist();
  }
  pageEnd(page: number, endedBy: PageEnd) {
    const p = [...this.s.pages].reverse().find((x) => x.page === page && !x.end);
    if (p) {
      p.end = Date.now();
      p.endedBy = endedBy;
    }
    this.persist();
  }
  finish() {
    this.s.end = Date.now();
    this.persist();
  }
}

// ---------------------------------------------------------------- metrics + export

export interface Metrics {
  durationSec: number;
  pageTimes: { page: number; sec: number; endedBy?: PageEnd }[];
  childUtterances: number;
  childQuestions: number;
  avgReading: number | null;
  readingHelps: number;
  flags: number;
}

export function metrics(s: Session): Metrics {
  const reads = s.entries.filter((e) => e.reading);
  return {
    durationSec: Math.round(((s.end ?? s.entries.at(-1)?.t ?? s.start) - s.start) / 1000),
    pageTimes: s.pages.map((p) => ({ page: p.page + 1, sec: Math.round(((p.end ?? Date.now()) - p.start) / 1000), endedBy: p.endedBy })),
    childUtterances: s.entries.filter((e) => e.kind === "kind").length,
    childQuestions: s.entries.filter((e) => e.kind === "kind" && e.question).length,
    avgReading: reads.length ? reads.reduce((a, e) => a + (e.reading?.accuracy ?? 0), 0) / reads.length : null,
    readingHelps: reads.reduce((a, e) => a + (e.reading?.helps ?? 0), 0),
    flags: s.entries.filter((e) => e.kind === "flag").length,
  };
}

const time = (t: number) => new Date(t).toLocaleTimeString("de-DE");
const date = (t: number) => new Date(t).toLocaleString("de-DE");

export function sessionText(s: Session): string {
  const m = metrics(s);
  const lines = [
    `Sitzung ${date(s.start)} – ${s.bookTitle} – ${s.mode}${s.childName ? ` – Kind: ${s.childName}` : ""}`,
    `Dauer ${m.durationSec}s · Äußerungen Kind ${m.childUtterances} · eigene Fragen ${m.childQuestions} · Lesegenauigkeit ${m.avgReading === null ? "–" : Math.round(m.avgReading * 100) + "%"} · Lesehilfen ${m.readingHelps} · Markierungen ${m.flags}`,
    `Seiten: ${m.pageTimes.map((p) => `S.${p.page} ${p.sec}s (${p.endedBy ?? "–"})`).join(", ")}`,
    "",
  ];
  for (const e of s.entries) {
    const who =
      e.kind === "kind" ? (e.question ? "Kind fragte" : "Kind") : e.kind === "begleiter" ? (e.speaker ?? "Begleiter") : e.kind === "flag" ? "⚑" : "Info";
    const extra = e.reading ? ` [Lesen: ${Math.round(e.reading.accuracy * 100)}%, Hilfen ${e.reading.helps}]` : "";
    lines.push(`${time(e.t)} S.${e.page + 1} ${who}: ${e.text}${extra}`);
  }
  return lines.join("\n");
}

function csvCell(v: unknown): string {
  const s = String(v ?? "");
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function sessionsCsv(all: Session[]): string {
  const rows = [["sitzung", "datum", "buch", "modus", "kind", "zeit", "seite", "art", "sprecher", "text", "eigene_frage", "lesegenauigkeit", "lesehilfen", "markierung"]];
  for (const s of all)
    for (const e of s.entries)
      rows.push([
        s.id, date(s.start), s.bookTitle, s.mode, s.childName ?? "", new Date(e.t).toISOString(), String(e.page + 1), e.kind,
        e.speaker ?? "", e.text, e.question ? "ja" : "", e.reading ? String(Math.round(e.reading.accuracy * 100)) : "",
        e.reading ? String(e.reading.helps) : "", e.flag ?? "",
      ]);
  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join("\n");
}
