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
import { hasRecognition, micTapped, needsTapToTalk, requestMic, startDictationFromTap, submitTyped } from "../speech/recognition";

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

/**
 * The child wants to talk. Works at any moment: while the companion reads, it stops and listens.
 * In the preview the claude.ai microphone must be opened inside this very click.
 */
function talkNow(engine: StoryEngine | null) {
  const s = ui.get();
  if (!s.started || s.paused) return;
  if (s.needTap) return micTapped();
  if (s.listening) return;
  engine?.requestInterrupt();
  startDictationFromTap();
}

function DevicePanel({ onTalk }: { onTalk: () => void }) {
  const listening = ui.use((s) => s.listening);
  const transcript = ui.use((s) => s.transcript);
  const needTap = ui.use((s) => s.needTap);
  const typed = ui.use((s) => s.typed);
  const micDenied = ui.use((s) => s.micDenied);
  const face = ui.use((s) => s.face);
  const [text, setText] = useState("");
  const started = ui.use((s) => s.started);
  const tapMode = needsTapToTalk();
  const label = listening ? "Ich höre zu …" : needTap ? "Tippen und sprechen" : tapMode ? "Sprechen" : "Ich will was sagen";
  return (
    <aside className="devicepanel">
      <button className="devicebtn" onClick={onTalk} aria-label="Mit dem Begleiter sprechen" disabled={!started}>
        <Companion size={150} />
      </button>
      <div className={`status status--${face}`} aria-live="polite">
        {listening ? "Ich höre zu …" : face === "thinking" ? "Ich überlege …" : face === "talking" ? "" : ""}
      </div>
      <div className={`transcript${transcript ? " transcript--on" : ""}`} aria-live="polite">
        {transcript}
      </div>
      {started && !typed && (
        <button
          className={`micbtn${needTap ? " micbtn--call" : ""}${listening ? " micbtn--on" : ""}`}
          onClick={onTalk}
          aria-label={label}
        >
          <span aria-hidden>🎤</span>
          <span>{label}</span>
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
    ui.set({ started: true, typed: !hasRecognition() });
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
        <DevicePanel onTalk={() => talkNow(engine.current)} />
      </div>

      {!started && (
        <div className="startoverlay">
          <button className="btn btn--big btn--primary startoverlay__btn" onClick={begin}>
            ▶ Los geht's
          </button>
          <p>
            {PREVIEW
              ? needsTapToTalk()
                ? "Erst plaudert ihr ein bisschen, dann lest ihr zusammen. Tippe auf „Sprechen“ oder auf den Begleiter, wann immer du etwas sagen oder fragen willst – auch mitten in der Geschichte."
                : "In diesem Browser gibt es hier kein Mikrofon: Antworten werden unten getippt. Am besten in Chrome oder Edge am Computer öffnen."
              : hasRecognition()
                ? "Erst plaudert ihr ein bisschen, dann lest ihr zusammen. Der Begleiter hört von selbst zu. Tippe auf ihn, wenn du ihn unterbrechen willst."
                : "Dieser Browser kann keine Sprache erkennen – du kannst deine Antworten tippen."}
          </p>
        </div>
      )}
      {paused && <SafetyPause onResume={() => engine.current?.resume()} />}
    </main>
  );
}
