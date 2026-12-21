import { useState } from "react";
import { DEFAULT_SETTINGS } from "../config";
import { MODES } from "../shared/types";
import { deleteAllData, loadSessions, metrics, sessionsCsv, sessionText, type Session } from "../state/log";
import { resetSettings, settings } from "../state/settings";

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fmtSec = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);
const modeName = (m: string) => MODES.find((x) => x.id === m)?.label ?? m;

function SessionCard({ s }: { s: Session }) {
  const [open, setOpen] = useState(false);
  const m = metrics(s);
  return (
    <li className="sess">
      <button className="sess__head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          <b>{new Date(s.start).toLocaleString("de-DE")}</b> · {s.bookTitle} · {modeName(s.mode)}
          {s.childName ? ` · ${s.childName}` : ""}
        </span>
        {m.flags > 0 && <span className="badge badge--flag">⚑ {m.flags}</span>}
      </button>
      <dl className="metrics">
        <div><dt>Dauer</dt><dd>{fmtSec(m.durationSec)}</dd></div>
        <div><dt>Äußerungen Kind</dt><dd>{m.childUtterances}</dd></div>
        <div><dt>Eigene Fragen</dt><dd>{m.childQuestions}</dd></div>
        <div><dt>Lesegenauigkeit</dt><dd>{m.avgReading === null ? "–" : `${Math.round(m.avgReading * 100)} %`}</dd></div>
        <div><dt>Lesehilfen</dt><dd>{m.readingHelps}</dd></div>
        <div><dt>Markierungen</dt><dd>{m.flags}</dd></div>
      </dl>
      <p className="pagetimes">
        {m.pageTimes.map((p) => (
          <span key={p.page}>
            S. {p.page}: {fmtSec(p.sec)} ({p.endedBy ?? "–"})
          </span>
        ))}
      </p>
      {open && (
        <ol className="logview">
          {s.entries.map((e, i) => (
            <li key={i} className={`le le--${e.kind}`}>
              <time>{new Date(e.t).toLocaleTimeString("de-DE")}</time>
              <span className="le__page">S.{e.page + 1}</span>
              <span className="le__who">
                {e.kind === "kind" ? (e.question ? "Kind fragte" : "Kind") : e.kind === "begleiter" ? e.speaker : e.kind === "flag" ? "⚑" : "Info"}
              </span>
              <span className="le__text">
                {e.text}
                {e.reading && ` [Lesen ${Math.round(e.reading.accuracy * 100)} %, Hilfen ${e.reading.helps}]`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

function Range({ label, k, min, max, step, unit, scale = 1 }: { label: string; k: keyof typeof DEFAULT_SETTINGS; min: number; max: number; step: number; unit?: string; scale?: number }) {
  const v = settings.use((s) => s[k]) as number;
  return (
    <label className="setting">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => settings.set({ [k]: Number(e.target.value) } as never)} />
      <output>
        {Math.round((v / scale) * 100) / 100}
        {unit}
      </output>
    </label>
  );
}

export function ParentArea({ onBack, onInfo, onDeleted }: { onBack: () => void; onInfo: () => void; onDeleted: () => void }) {
  const [tab, setTab] = useState<"log" | "settings">("log");
  const [sessions, setSessions] = useState(() => loadSessions().reverse());
  const [msg, setMsg] = useState("");
  const autoListen = settings.use((s) => s.autoListen);

  const copy = async () => {
    const text = sessions.map(sessionText).join("\n\n――――――――――\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setMsg("Kopiert.");
    } catch {
      download("story-begleiter-protokoll.txt", text, "text/plain");
      setMsg("Als Textdatei gespeichert.");
    }
  };
  const [sure, setSure] = useState(false);
  const del = () => {
    if (!sure) {
      setSure(true);
      setMsg("Nochmal tippen zum Löschen.");
      setTimeout(() => setSure(false), 5000);
      return;
    }
    setSure(false);
    deleteAllData();
    setSessions([]);
    onDeleted();
    setMsg("Alle Daten gelöscht.");
  };

  return (
    <main className="screen screen--parent">
      <header className="screenbar">
        <button className="btn btn--ghost" onClick={onBack}>
          ← Zurück
        </button>
        <h1>Test- und Elternbereich</h1>
        <button className="btn btn--ghost" onClick={onInfo}>
          Datenschutz-Info
        </button>
      </header>
      <nav className="tabs">
        <button className={tab === "log" ? "on" : ""} onClick={() => setTab("log")}>
          Sitzungen ({sessions.length})
        </button>
        <button className={tab === "settings" ? "on" : ""} onClick={() => setTab("settings")}>
          Einstellungen
        </button>
      </nav>
      {tab === "log" ? (
        <section className="parentsec">
          <div className="exportbar">
            <button className="btn" onClick={copy} disabled={!sessions.length}>
              Als Text kopieren
            </button>
            <button className="btn" onClick={() => download("story-begleiter-sitzungen.csv", sessionsCsv([...sessions].reverse()), "text/csv")} disabled={!sessions.length}>
              CSV herunterladen
            </button>
            <button className="btn" onClick={() => download("story-begleiter-sitzungen.json", JSON.stringify([...sessions].reverse(), null, 2), "application/json")} disabled={!sessions.length}>
              JSON herunterladen
            </button>
            <button className="btn btn--danger" onClick={del}>
              {sure ? "Wirklich alles löschen?" : "Alle Daten löschen"}
            </button>
            {msg && <span className="msg">{msg}</span>}
          </div>
          {sessions.length === 0 ? <p className="empty">Noch keine Sitzungen auf diesem Gerät.</p> : <ul className="sessions">{sessions.map((s) => <SessionCard key={s.id} s={s} />)}</ul>}
        </section>
      ) : (
        <section className="parentsec settings">
          <Range label="Stille bis Ende einer Antwort (Gespräch)" k="conversationEndSilenceMs" min={1000} max={5000} step={250} unit=" s" scale={1000} />
          <Range label="Stille nach „Sollen wir weiterlesen?“" k="continueSilenceMs" min={4000} max={20000} step={1000} unit=" s" scale={1000} />
          <Range label="Pause zwischen Wörtern beim Vorlesen" k="readingWordGapMs" min={2000} max={12000} step={500} unit=" s" scale={1000} />
          <Range label="Stille bis zur Lesehilfe" k="readingHelpSilenceMs" min={3000} max={20000} step={500} unit=" s" scale={1000} />
          <Range label="Fragen des Begleiters pro Seite" k="maxQuestionsPerPage" min={1} max={4} step={1} />
          <Range label="Gesprächsrunden pro Seite (Obergrenze)" k="maxExchangesPerPage" min={2} max={15} step={1} />
          <Range label="Sprechtempo" k="voiceSpeed" min={0.7} max={1.2} step={0.05} unit="×" />
          <Range label="Lautstärke Musik" k="musicVolume" min={0} max={1} step={0.05} />
          <label className="setting setting--check">
            <input type="checkbox" checked={autoListen} onChange={(e) => settings.set({ autoListen: e.target.checked })} />
            <span>Automatisch zuhören (sonst Mikrofon-Knopf antippen)</span>
          </label>
          <button className="btn" onClick={resetSettings}>
            Standardwerte
          </button>
        </section>
      )}
    </main>
  );
}
