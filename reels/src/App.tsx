import { useEffect, useRef, useState } from "react";
import { APP, RESPONSIBLE } from "../../src/config";
import { TEST, clearLog, isSoundOn, readLog, setSoundOn, unlock } from "./audio";
import { parentContinue, startAge, startStory, stopAll, talkNow } from "./engine";
import type { Age } from "./lines";
import { CONSENT_KEY, requestMic, retryMic, submitTyped } from "./listen";
import { NAMES, storiesFor } from "./stories";
import { ui } from "./store";

export function App() {
  const screen = ui.use((s) => s.screen);
  const pause = ui.use((s) => s.pause);
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const [consent, setConsent] = useState(() => {
    try {
      return !!localStorage.getItem(CONSENT_KEY) || TEST;
    } catch {
      return true;
    }
  });
  if (hash === "#datenschutz") return <Privacy />;
  return (
    <>
      {screen === "start" && (consent ? <Start /> : <Consent onDone={() => setConsent(true)} />)}
      {screen === "feed" && <Feed />}
      {screen === "eltern" && <Eltern />}
      {pause && <Pause />}
    </>
  );
}

// ------------------------------------------------------------------ consent (parents, once per device)

/** Short, plain list of what is shared. One tap "Ja", or go on without the microphone. */
function Consent({ onDone }: { onDone: () => void }) {
  const choose = (v: "ja" | "ohne-mikro") => {
    try {
      localStorage.setItem(CONSENT_KEY, v);
      localStorage.setItem(CONSENT_KEY + ".datum", new Date().toISOString());
    } catch {
      /* private mode: ask again next time */
    }
    onDone();
  };
  return (
    <main className="start consent">
      <header className="start__head">
        <h1>{APP.name}</h1>
        <p>Kurz für Eltern, bevor es losgeht:</p>
      </header>
      <ul className="consent__list">
        <li>
          <span>🎤</span>
          <p>
            <b>Mikrofon:</b> Ihr Kind kann mit dem Begleiter sprechen. Das Mikrofon hört nur zu, wenn Ihr Kind dran ist. Wir
            speichern keine Tonaufnahmen.
          </p>
        </li>
        <li>
          <span>💬</span>
          <p>
            <b>Sprache wird zu Text:</b> Das macht der Browser selbst. In Chrome und auf Android geht die Stimme dafür an den
            Sprachdienst von Google, in Safari an Apple. Was diese Anbieter damit tun, liegt nicht bei uns.
          </p>
        </li>
        <li>
          <span>📱</span>
          <p>
            <b>Nur auf diesem Gerät gespeichert:</b> ein Text-Protokoll (was gesagt wurde) und Einstellungen, für unseren Test.
          </p>
        </li>
        <li>
          <span>🚫</span>
          <p>
            <b>Nicht dabei:</b> kein Konto, kein Name, keine Werbung, keine Tracker. Die Antworten des Begleiters kommen nicht von
            einer KI: Er sagt nur vorher geschriebene Sätze. Die Seite liegt bei GitHub; wie bei jeder Website sieht der Server die
            IP-Adresse.
          </p>
        </li>
        <li>
          <span>✋</span>
          <p>
            <b>Freiwillig:</b> Die Teilnahme ist freiwillig. Sie können jederzeit aufhören, Ihre Einwilligung zurücknehmen und das
            Protokoll löschen, im Eltern-Bereich (⚙ oben rechts, 3 Sekunden halten).
          </p>
        </li>
        <li>
          <span>👤</span>
          <p>
            <b>Verantwortlich:</b> <Responsible />
          </p>
        </li>
      </ul>
      <p className="consent__policy">
        Mehr dazu in der{" "}
        <a href="#datenschutz" target="_blank" rel="noopener">
          Datenschutzerklärung
        </a>
        .
      </p>
      <button className="bigbtn" onClick={() => choose("ja")}>
        Ja, einverstanden
      </button>
      <button className="bigbtn bigbtn--soft" onClick={() => choose("ohne-mikro")}>
        Ohne Mikrofon (Tippen)
      </button>
    </main>
  );
}

/** Name, address and email of the person responsible; a visible gap while not filled in. */
function Responsible() {
  const gap = (x: string) => x || "[noch eintragen]";
  return (
    <>
      {gap(RESPONSIBLE.name)}, {gap(RESPONSIBLE.address)},{" "}
      {RESPONSIBLE.email ? <a href={`mailto:${RESPONSIBLE.email}`}>{RESPONSIBLE.email}</a> : gap("")}
    </>
  );
}

/** The full privacy policy (opened with #datenschutz). Plain German, for parents. */
function Privacy() {
  return (
    <main className="start privacy-page">
      <header className="start__head">
        <h1>Datenschutzerklärung</h1>
        <p>{APP.name} – Testversion</p>
      </header>
      <section>
        <h2>1. Verantwortlich</h2>
        <p>
          <Responsible />
        </p>
      </section>
      <section>
        <h2>2. Worum es geht</h2>
        <p>
          {APP.name} ist eine Test-Version für Kinder von 4 bis 12 Jahren: kurze Geschichten zum Anschauen, Lesen und Mitspielen.
          Wir testen damit, wie Kinder und Eltern die Idee finden. Die Teilnahme ist freiwillig.
        </p>
      </section>
      <section>
        <h2>3. Welche Daten verarbeitet werden</h2>
        <p>
          <b>Stimme und Spracherkennung.</b> Wenn Sie zustimmen, nutzt die App das Mikrofon, aber nur, wenn Ihr Kind an der Reihe
          ist. Die Umwandlung von Sprache in Text macht der Browser. In Google Chrome und auf Android-Geräten wird die Stimme dafür
          an den Sprachdienst von Google übertragen, in Safari an Apple. Wir speichern keine Tonaufnahmen. Was Google oder Apple
          mit den Daten tun, richtet sich nach deren eigenen Datenschutzbestimmungen und liegt nicht bei uns. Ohne Mikrofon
          (Tippen) wird keine Stimme übertragen.
        </p>
        <p>
          <b>Text-Protokoll auf dem Gerät.</b> Was der Begleiter und das Kind gesagt haben (als Text), mit Uhrzeit, sowie
          Einstellungen und Ihre Einwilligung werden im Speicher des Browsers auf diesem Gerät abgelegt. Diese Daten werden nicht
          an uns oder an einen Server gesendet.
        </p>
        <p>
          <b>Aufruf der Website.</b> Die Seite wird bei GitHub Pages (GitHub Inc., ein Unternehmen von Microsoft, USA)
          bereitgestellt. Wie bei jeder Website verarbeitet der Server dabei technische Daten wie die IP-Adresse, um die Seite
          auszuliefern.
        </p>
        <p>
          <b>Nicht verarbeitet:</b> kein Konto, kein Name, keine Fotos, keine Werbung, keine Cookies zur Analyse, keine Tracker.
          Die Antworten des Begleiters kommen nicht von einer KI; er sagt nur vorher geschriebene Sätze. Die Stimmen sind vorab
          aufgenommen.
        </p>
      </section>
      <section>
        <h2>4. Rechtsgrundlage</h2>
        <p>
          Ihre Einwilligung als Elternteil oder Erziehungsberechtigte Person (Art. 6 Abs. 1 lit. a und Art. 8 DSGVO). Sie können
          sie jederzeit für die Zukunft zurücknehmen.
        </p>
      </section>
      <section>
        <h2>5. Wie lange gespeichert wird</h2>
        <p>
          Das Protokoll bleibt auf dem Gerät, bis Sie es löschen: im Eltern-Bereich (⚙ oben rechts, 3 Sekunden halten) mit „Alles
          löschen“, oder indem Sie die Website-Daten im Browser löschen.
        </p>
      </section>
      <section>
        <h2>6. Ihre Rechte</h2>
        <p>
          Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Widerspruch, das Recht,
          Ihre Einwilligung jederzeit zu widerrufen („Einwilligung zurücknehmen“ im Eltern-Bereich), und das Recht, sich bei einer
          Datenschutz-Aufsichtsbehörde zu beschweren. Für Fragen schreiben Sie an die oben genannte Person.
        </p>
      </section>
      <button
        className="bigbtn"
        onClick={() => {
          history.replaceState(null, "", location.pathname + location.search);
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        }}
      >
        Zurück
      </button>
    </main>
  );
}

// ------------------------------------------------------------------ start

const AGES: { age: Age; label: string; sub: string; img: string }[] = [
  { age: "bilder", label: "4–6", sub: "Bilder-Geschichten", img: "mond-2" },
  { age: "lesen", label: "7–10", sub: "Zusammen lesen", img: "mond-3" },
  { age: "theater", label: "11–12", sub: "Theater spielen", img: "mond-1" },
];

function Start() {
  const [info, setInfo] = useState(false);
  const go = (age: Age) => {
    unlock(); // must be inside the tap
    void requestMic();
    startAge(age);
  };
  return (
    <main className="start">
      <header className="start__head">
        <h1>{APP.name}</h1>
        <p>Kurze Geschichten zum Anschauen, Lesen und Spielen.</p>
      </header>
      <div className="ages">
        {AGES.map((a) => (
          <button key={a.age} className={`age age--${a.age}`} onClick={() => go(a.age)}>
            <Pic name={a.img} className="age__img" />
            <span className="age__label">{a.label}</span>
            <span className="age__sub">{a.sub}</span>
          </button>
        ))}
      </div>
      <p className="privacy">
        Für Eltern: kein Konto, keine Werbung. Gesprochenes wird im Browser zu Text, nichts wird auf einem Server gespeichert.{" "}
        <button className="linkbtn" onClick={() => setInfo(!info)}>
          {info ? "Weniger" : "Mehr dazu"}
        </button>
      </p>
      {info && (
        <div className="info">
          <p>
            <b>Was passiert mit der Sprache?</b> Das Mikrofon hört nur zu, wenn das Kind dran ist. Die Spracherkennung des Browsers
            macht daraus Text (bei Chrome über den Sprachdienst von Google). Tonaufnahmen werden nicht gespeichert.
          </p>
          <p>
            <b>Was wird gespeichert?</b> Nur ein Text-Protokoll auf diesem Gerät, für unseren Test. Sie können es im Eltern-Bereich
            (Symbol oben rechts, 3 Sekunden gedrückt halten) ansehen und mit einem Tipp löschen.
          </p>
          <p>
            <b>Antworten:</b> Der Begleiter sagt nur vorher geschriebene, geprüfte Sätze. Es gibt keine KI-Antworten in dieser
            Testversion.
          </p>
        </div>
      )}
      <Gate />
    </main>
  );
}

function Pic({ name, className }: { name: string; className?: string }) {
  const [missing, setMissing] = useState(false);
  useEffect(() => setMissing(false), [name]);
  if (missing)
    return (
      <div className={`${className ?? ""} pic--missing`} role="img" aria-label="Bild kommt bald">
        <svg viewBox="0 0 100 100" width="34%">
          <circle cx="50" cy="50" r="30" fill="#ffe7a8" opacity=".85" />
          <circle cx="62" cy="42" r="26" fill="#2a3166" />
        </svg>
        <span>Bild kommt bald</span>
      </div>
    );
  return <img className={className} src={`bilder/${name}.jpg`} alt="" draggable={false} onError={() => setMissing(true)} />;
}

// ------------------------------------------------------------------ feed (Reels)

function Feed() {
  const s = ui.use((x) => x);
  const story = storiesFor(s.age)[s.story];
  const pic = story.bilder[s.picture];
  const touch = useRef<{ x: number; y: number } | null>(null);
  const wheel = useRef(0);

  const go = (d: number) => {
    const n = s.story + d;
    if (n >= 0 && n < storiesFor(s.age).length) startStory(n);
  };
  const onEnd = (x: number, y: number) => {
    if (touch.current === null) return;
    const dy = touch.current.y - y;
    const dx = Math.abs(touch.current.x - x);
    touch.current = null;
    // A tap or a small scroll in the text must never skip a story.
    if (Math.abs(dy) > 140 && dx < Math.abs(dy) / 2) go(dy > 0 ? 1 : -1);
  };

  return (
    <main
      className={`feed feed--${s.age}`}
      onTouchStart={(e) => (touch.current = (e.target as HTMLElement).closest(".readtext, .script, .bubble, .endcard") ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => onEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
      onWheel={(e) => {
        const now = Date.now();
        if (Math.abs(e.deltaY) > 40 && now - wheel.current > 900) {
          wheel.current = now;
          go(e.deltaY > 0 ? 1 : -1);
        }
      }}
    >
      <div className="topbar">
        <button
          className="iconbtn"
          aria-label="Zurück zur Altersauswahl"
          onClick={() => {
            stopAll();
            ui.set({ screen: "start" });
          }}
        >
          ←
        </button>
        <div className="topbar__title">
          <b>{story.title}</b>
          <span>
            Geschichte {s.story + 1} von {storiesFor(s.age).length}
          </span>
        </div>
        <SoundToggle />
        <Gate />
      </div>

      <div key={`${s.story}-${s.picture}`} className="stage">
        <img className="stage__bg" src={`bilder/${pic.img}.jpg`} alt="" aria-hidden onError={(e) => (e.currentTarget.style.display = "none")} />
        <Pic name={pic.img} className="stage__img" />
        {s.age === "theater" && <Script />}
      </div>

      {s.age === "lesen" && <ReadText />}

      <div className="dots" aria-label={`Bild ${s.picture + 1} von 4`}>
        {story.bilder.map((_, i) => (
          <i key={i} className={i === s.picture ? "on" : i < s.picture ? "seen" : ""} />
        ))}
      </div>

      <div className="dock">
        <button className="companion" onClick={talkNow} aria-label="Tippe mich an, dann höre ich zu">
          <Face />
        </button>
        <div className="bubble">
          {s.listening ? (
            <>
              <span className="bubble__hint">Ich höre zu …</span>
              <span>{s.transcript}</span>
            </>
          ) : (
            <span className="bubble__hint">{s.typed ? "" : "Tipp mich an, wenn du was sagen willst!"}</span>
          )}
          {s.typed && s.listening && <Typed />}
        </div>
        <div className="nav">
          <button className="navbtn" disabled={s.story === 0} onClick={() => go(-1)} aria-label="Vorherige Geschichte">
            ↑
          </button>
          <button className="navbtn navbtn--next" disabled={s.story === storiesFor(s.age).length - 1} onClick={() => go(1)} aria-label="Nächste Geschichte">
            ↓
          </button>
        </div>
      </div>

      {s.celebrate && <Confetti />}
      {s.storyEnd && !s.done && (
        <div className="endcard">
          <h2>Ende!</h2>
          <button className="bigbtn" onClick={() => go(1)}>
            Nächste Geschichte ↓
          </button>
          <button className="bigbtn bigbtn--soft" onClick={() => startStory(s.story)}>
            Nochmal
          </button>
        </div>
      )}
      {s.done && (
        <div className="doneover">
          <h2>Alle Geschichten geschafft!</h2>
          <button className="bigbtn" onClick={() => startStory(0)}>
            Nochmal von vorn
          </button>
          <button
            className="bigbtn bigbtn--soft"
            onClick={() => {
              stopAll();
              ui.set({ screen: "start", done: false });
            }}
          >
            Anderes Alter
          </button>
        </div>
      )}
    </main>
  );
}

function ReadText() {
  const s = ui.use((x) => x);
  const b = storiesFor(s.age)[s.story].bilder[s.picture];
  const erz = b.zusammen?.erz ?? b.lesen;
  const kind = b.zusammen?.kind ?? b.kindLiest;
  return (
    <div className="readtext">
      <p className="readtext__erz">
        <span className="kidline__who">Ich lese</span>
        <span>
          <Words text={erz} />
        </span>
      </p>
      {kind && <Line line={kind} who="Du liest" active={s.readLine === kind} />}
    </div>
  );
}

/** Words light up one by one while the voice reads them (like karaoke). */
function Words({ text }: { text: string }) {
  const saying = ui.use((x) => x.sayingText === text);
  const progress = ui.use((x) => (x.sayingText === text ? x.sayProgress : 0));
  const words = text.split(/\s+/);
  const total = text.length;
  let chars = 0;
  return (
    <>
      {words.map((w, i) => {
        chars += w.length + 1;
        const lit = saying && chars - w.length / 2 <= progress * total;
        return (
          <span key={i} className={lit ? "lit" : saying ? "dim" : ""}>
            {w}{" "}
          </span>
        );
      })}
    </>
  );
}

function Line({ line, who, active }: { line: string; who: string; active: boolean }) {
  const matched = ui.use((x) => x.readMatched);
  const helping = ui.use((x) => x.sayingText === line);
  let j = -1;
  return (
    <div className={`kidline${active ? " kidline--on" : ""}`}>
      <span className="kidline__who">{helping ? "Wir lesen zusammen" : who}</span>
      <span className="kidline__text">
        {helping ? (
          <Words text={line} />
        ) : (
          line.split(/\s+/).map((w, i) => {
            if (/\p{L}/u.test(w)) j++;
            const lit = active && !!matched?.[j];
            return (
              <span key={i} className={lit ? "lit" : ""}>
                {w}{" "}
              </span>
            );
          })
        )}
      </span>
    </div>
  );
}

/** Background sounds and effects on/off (remembered on this device). Voices always stay on. */
function SoundToggle() {
  const [on, setOn] = useState(isSoundOn());
  return (
    <button
      className="iconbtn"
      aria-label={on ? "Hintergrundgeräusche aus" : "Hintergrundgeräusche an"}
      aria-pressed={on}
      onClick={() => {
        setSoundOn(!on);
        setOn(!on);
      }}
    >
      {on ? "🔊" : "🔈"}
    </button>
  );
}

function Script() {
  const s = ui.use((x) => x);
  const story = storiesFor(s.age)[s.story];
  const lines = story.bilder[s.picture].skript;
  return (
    <div className="script">
      {lines.map((l, i) =>
        l.sfx ? (
          <p key={i} className={`script__line script__sfx${s.sayingText === l.text ? " script__line--on" : ""}`}>
            ({l.text})
          </p>
        ) : l.kind ? (
          <Line key={i} line={l.text} who={`Du (${NAMES[l.speaker]})`} active={s.readLine === l.text} />
        ) : (
          <p key={i} className={`script__line${s.sayingText === l.text ? " script__line--on" : ""}`}>
            <b>{NAMES[l.speaker]}:</b> <Words text={l.text} />
          </p>
        ),
      )}
    </div>
  );
}

function Typed() {
  const [t, setT] = useState("");
  const blocked = ui.use((s) => s.micBlocked);
  return (
    <>
    {blocked && (
      <button className="micbtn" onClick={retryMic}>
        🎤 Mikrofon erlauben
      </button>
    )}
    <form
      className="typed"
      onSubmit={(e) => {
        e.preventDefault();
        submitTyped(t);
        setT("");
      }}
    >
      <input value={t} onChange={(e) => setT(e.target.value)} placeholder="Hier tippen …" autoFocus />
      <button>OK</button>
    </form>
    </>
  );
}

function Face() {
  const face = ui.use((s) => s.face);
  const level = ui.use((s) => s.level);
  const listening = ui.use((s) => s.listening);
  const mouth = face === "talking" ? 3 + level * 22 : 0;
  return (
    <div className={`device device--${face}${listening ? " device--listening" : ""}`}>
      <svg viewBox="0 0 200 200">
        <defs>
          <radialGradient id="dbg" cx="50%" cy="40%">
            <stop offset="0" stopColor="#262e5c" />
            <stop offset="1" stopColor="#0d1128" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="100" fill="url(#dbg)" />
        <g fill="#ffe7a8" stroke="#ffe7a8">
          {face === "happy" ? (
            <>
              <path d="M52 92 q 16 -18 32 0" strokeWidth="7" fill="none" strokeLinecap="round" />
              <path d="M116 92 q 16 -18 32 0" strokeWidth="7" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <g className="device__eyes">
              <ellipse cx="68" cy="88" rx="12" ry="16" stroke="none" />
              <ellipse cx="132" cy="88" rx="12" ry="16" stroke="none" />
            </g>
          )}
          {face === "talking" ? (
            <ellipse cx="100" cy="140" rx={16 + level * 4} ry={mouth / 2 + 2} stroke="none" />
          ) : face === "listening" ? (
            <ellipse cx="100" cy="140" rx="7" ry="5" stroke="none" />
          ) : (
            <path d="M80 134 q 20 18 40 0" strokeWidth="6" fill="none" strokeLinecap="round" />
          )}
        </g>
      </svg>
    </div>
  );
}

function Confetti() {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 24 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.12}s`, background: ["#ffd36e", "#ff9db5", "#9be7c4", "#a8c7ff"][i % 4] }} />
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ parents

function Pause() {
  return (
    <div className="pause" role="alertdialog" aria-label="Bitte kurz zum Kind schauen">
      <div className="pause__card">
        <h2>Bitte kurz zum Kind schauen</h2>
        <p>Ihr Kind hat etwas erzählt, das wichtig sein könnte. Die Geschichte ist pausiert.</p>
        <p className="pause__help">
          <b>Nummer gegen Kummer: 116 111</b>
          <br />
          Kinder- und Jugendtelefon, kostenlos
        </p>
        <button className="bigbtn" onClick={parentContinue}>
          Weiter
        </button>
      </div>
    </div>
  );
}

/** Parent gate: hold 3 seconds. */
function Gate() {
  const [p, setP] = useState(0);
  const t = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (t.current) clearInterval(t.current);
    t.current = null;
    setP(0);
  };
  const begin = () => {
    stop();
    const s = Date.now();
    t.current = setInterval(() => {
      const v = (Date.now() - s) / 3000;
      setP(v);
      if (v >= 1) {
        stop();
        stopAll();
        ui.set({ screen: "eltern" });
      }
    }, 50);
  };
  return (
    <button
      className="gate"
      aria-label="Eltern-Bereich: 3 Sekunden gedrückt halten"
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      style={{ background: `conic-gradient(#ffd36e ${p * 360}deg, rgba(255,255,255,.18) 0)` }}
    >
      <span>⚙</span>
    </button>
  );
}

function Eltern() {
  const [log, setLog] = useState(readLog());
  const [copied, setCopied] = useState(false);
  const text = log.map((e) => `${new Date(e.t).toLocaleString("de-DE")}  ${e.who}: ${e.text}`).join("\n");
  const flags = log.filter((e) => e.who.startsWith("⚠")).length;
  const kid = log.filter((e) => e.who.startsWith("Kind")).length;
  const download = (name: string, data: string, type: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    a.click();
  };
  const csv = "Zeit;Wer;Text\n" + log.map((e) => [new Date(e.t).toISOString(), e.who, e.text].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\n");
  return (
    <main className="eltern">
      <h1>Eltern- und Test-Bereich</h1>
      <p>
        {log.length} Einträge · {kid} Äußerungen des Kindes · {flags} Sicherheits-Hinweise
      </p>
      <div className="eltern__btns">
        <button className="bigbtn bigbtn--soft" onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true))}>
          {copied ? "Kopiert" : "Als Text kopieren"}
        </button>
        <button className="bigbtn bigbtn--soft" onClick={() => download("protokoll.csv", csv, "text/csv")}>
          CSV
        </button>
        <button className="bigbtn bigbtn--soft" onClick={() => download("protokoll.json", JSON.stringify(log, null, 2), "application/json")}>
          JSON
        </button>
        <button
          className="bigbtn bigbtn--warn"
          onClick={() => {
            clearLog();
            setLog([]);
          }}
        >
          Alles löschen
        </button>
        <button
          className="bigbtn bigbtn--soft"
          onClick={() => {
            localStorage.removeItem(CONSENT_KEY);
            localStorage.removeItem(CONSENT_KEY + ".datum");
            localStorage.removeItem("sb.reels.consent");
            location.reload();
          }}
        >
          Einwilligung zurücknehmen
        </button>
      </div>
      <pre className="eltern__log">{text || "Noch keine Einträge."}</pre>
      <button className="bigbtn" onClick={() => ui.set({ screen: "start" })}>
        Zurück
      </button>
    </main>
  );
}
