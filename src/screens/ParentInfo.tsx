import { APP } from "../config";

export function ParentInfo({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen screen--parent">
      <header className="screenbar">
        <button className="btn btn--ghost" onClick={onBack}>
          ← Zurück
        </button>
        <h1>Info für Eltern</h1>
        <span />
      </header>
      <article className="prose">
        <h2>Was passiert mit den Daten?</h2>
        <ul>
          <li>
            <b>Sprache → Text im Browser.</b> Das Mikrofon wird nur benutzt, wenn Ihr Kind dran ist. Die Spracherkennung des Browsers macht daraus Text. Je nach
            Browser geschieht das über den Sprachdienst des Browser-Herstellers (z. B. Google bei Chrome, Apple bei Safari). {APP.name} speichert keine Tonaufnahmen.
          </li>
          <li>
            <b>Text → KI für Antworten.</b> Wenn Ihr Kind etwas erzählt oder fragt, geht der Text (ohne Adressen, Telefonnummern und Nachnamen, die werden vorher
            entfernt) an eine KI (Claude von Anthropic), die eine kurze, kindgerechte Antwort schreibt. Jede Antwort wird vor dem Vorlesen mehrfach geprüft.
          </li>
          <li>
            <b>Text → Stimme.</b> Die Antworten werden von einem Sprachdienst (ElevenLabs) vorgelesen. Die Sätze der Geschichte sind vorher aufgenommen.
          </li>
          <li>
            <b>Nichts wird auf einem Server gespeichert.</b> Unser Server leitet nur weiter und speichert nichts. Das Protokoll der Sitzungen liegt nur auf diesem
            Gerät.
          </li>
          <li>Keine Anmeldung, keine Werbung, kein Tracking, keine Analyse-Dienste.</li>
        </ul>
        <h2>Daten löschen</h2>
        <p>
          Im Elternbereich (Symbol 👪 drei Sekunden gedrückt halten) gibt es den Knopf <b>„Alle Daten löschen“</b>. Damit sind alle Protokolle und der Vorname
          sofort von diesem Gerät gelöscht. Auch das Löschen der Website-Daten im Browser entfernt alles.
        </p>
        <h2>Sicherheit</h2>
        <p>
          Der Begleiter ist immer freundlich und ruhig. Schimpfwörter werden nicht wiederholt. Wenn Ihr Kind etwas Belastendes erzählt, empfiehlt der Begleiter,
          mit einem vertrauten Erwachsenen zu sprechen, und die Geschichte pausiert mit einem Hinweis für Sie (Nummer gegen Kummer: 116 111).
        </p>
      </article>
    </main>
  );
}
