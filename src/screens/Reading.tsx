import { useEffect, useRef, useState } from "react";
import { registerSounds, preloadSounds, startAmbience, unlockAudio } from "../audio/sound";
import { checkServer, stopSpeaking, warmUpVoices } from "../audio/voice";
import { Book } from "../components/Book";
import { Companion } from "../components/Companion";
import { HoldButton } from "../components/ParentGate";
import { StoryEngine } from "../engine/session";
import { PREVIEW } from "../config";
import { MODES, type Book as BookT, type Mode } from "../shared/types";
import { soundPrefs } from "../state/settings";
import { resetUi, ui } from "../state/ui";
import { hasRecognition, micTapped, requestMic, submitTyped } from "../speech/recognition";

function SoundMenu() {
  const prefs = soundPrefs.use((s) => s);
  const [open, setOpen] = useState(false);
  const allOff = !prefs.music && !prefs.effects;
  return (
    <div className="soundmenu">
      <button className="iconbtn" aria-label="Ton-Einstellungen" aria-expanded={open} onClick={() => setOpen(!open)}>
        {allOff ? "🔈" : "🔊"}
      </button>
      {open && (
        <div className="soundmenu__pop" role="menu">
          <label>
            <input type="checkbox" checked={prefs.music} onChange={(e) => soundPrefs.set({ music: e.target.checked })} /> Musik
          </label>
          <label>
            <input type="checkbox" checked={prefs.effects} onChange={(e) => soundPrefs.set({ effects: e.target.checked })} /> Geräusche
          </label>
        </div>
      )}
    </div>
  );
}

function DevicePanel() {
  const listening = ui.use((s) => s.listening);
  const transcript = ui.use((s) => s.transcript);
  const needTap = ui.use((s) => s.needTap);
  const typed = ui.use((s) => s.typed);
  const micDenied = ui.use((s) => s.micDenied);
  const face = ui.use((s) => s.face);
  const [text, setText] = useState("");
  return (
    <aside className="devicepanel">
      <Companion size={150} />
      <div className={`status status--${face}`} aria-live="polite">
        {listening ? "Ich höre zu …" : face === "thinking" ? "Ich überlege …" : face === "talking" ? "" : ""}
      </div>
      <div className={`transcript${transcript ? " transcript--on" : ""}`} aria-live="polite">
        {transcript}
      </div>
      {needTap && (
        <button className="micbtn" onClick={micTapped} aria-label="Zum Sprechen tippen">
          <span aria-hidden>🎤</span>
          <span>Tippen und sprechen</span>
        </button>
      )}
      {typed && (
        <form
          className="typed"
          onSubmit={(e) => {
            e.preventDefault();
            submitTyped(text);
            setText("");
          }}
        >
          <label className="typed__label">{micDenied ? "Mikrofon ist aus. Tippen:" : "Tippen:"}</label>
          <div className="typed__row">
            <input value={text} onChange={(e) => setText(e.target.value)} disabled={!listening} maxLength={300} autoComplete="off" aria-label="Antwort tippen" />
            <button className="btn" disabled={!listening || !text.trim()}>
              OK
            </button>
          </div>
        </form>
      )}
    </aside>
  );
}

function SafetyPause({ onResume }: { onResume: () => void }) {
  return (
    <div className="pause" role="alertdialog" aria-labelledby="pause-title">
      <div className="pause__card">
        <h2 id="pause-title">Bitte kurz zum Kind schauen</h2>
        <p>Ihr Kind hat etwas gesagt, das ihm vielleicht Sorgen macht. Die Geschichte macht eine Pause.</p>
        <p className="pause__phone">
          Nummer gegen Kummer: <a href="tel:116111">116 111</a>
          <br />
          <small>Kinder- und Jugendtelefon, kostenlos</small>
        </p>
        <p className="pause__small">Für Eltern: Elterntelefon 0800 111 0 550 (kostenlos). Der Hinweis steht auch im Protokoll.</p>
        <HoldButton label="Weiter (3 Sek. halten)" onDone={onResume} className="btn btn--big" />
      </div>
    </div>
  );
}

export function Reading({
  book,
  mode,
  childName,
  onEnd,
  onRestart,
  onExit,
  onParent,
}: {
  book: BookT;
  mode: Mode;
  childName?: string;
  onEnd: () => void;
  onRestart: () => void;
  onExit: () => void;
  onParent: () => void;
}) {
  const engine = useRef<StoryEngine | null>(null);
  const started = ui.use((s) => s.started);
  const paused = ui.use((s) => s.paused);
  const modeInfo = MODES.find((m) => m.id === mode)!;

  useEffect(() => {
    resetUi();
    registerSounds(book.sounds);
    warmUpVoices();
    return () => {
      engine.current?.stop();
      engine.current = null;
      stopSpeaking();
    };
  }, [book]);

  const begin = async () => {
    // This tap unlocks sound and asks for the microphone once.
    unlockAudio();
    startAmbience();
    preloadSounds();
    ui.set({ started: true, typed: !hasRecognition });
    await Promise.all([requestMic(), checkServer()]);
    const e = new StoryEngine(book, mode, childName, onEnd);
    engine.current = e;
    void e.run();
  };

  const leave = (f: () => void) => {
    engine.current?.stop();
    engine.current = null;
    f();
  };

  return (
    <main className={`screen screen--reading mode--${mode}`}>
      <header className="topbar">
        <div className="topbar__title">
          <strong>{book.title}</strong>
          <span className="topbar__mode">{modeInfo.label}</span>
        </div>
        <div className="topbar__actions">
          <button className="btn btn--ghost btn--small" onClick={() => leave(onRestart)}>
            Zum Anfang
          </button>
          <button className="btn btn--ghost btn--small" onClick={() => leave(onExit)} aria-label="Zum Bücherregal">
            Bücherregal
          </button>
          <SoundMenu />
          <HoldButton className="hold--icon" label="👪" onDone={() => leave(onParent)} />
        </div>
      </header>

      <div className="desk">
        <Book book={book} mode={mode} />
        <DevicePanel />
      </div>

      {!started && (
        <div className="startoverlay">
          <button className="btn btn--big btn--primary startoverlay__btn" onClick={begin}>
            ▶ Geschichte starten
          </button>
          <p>
            {PREVIEW
              ? "Vorschau: ohne Mikrofon und ohne KI. Antworten werden unten getippt; der Begleiter antwortet mit vorgeschriebenen Sätzen."
              : hasRecognition
                ? "Danach hört der Begleiter von selbst zu, wenn du dran bist."
                : "Dieser Browser kann keine Sprache erkennen – du kannst deine Antworten tippen."}
          </p>
        </div>
      )}
      {paused && <SafetyPause onResume={() => engine.current?.resume()} />}
    </main>
  );
}
