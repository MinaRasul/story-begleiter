import { Companion } from "../components/Companion";
import { Scene } from "../components/Scenes";
import { APP } from "../config";

export function Start({ onGo, onInfo }: { onGo: () => void; onInfo: () => void }) {
  return (
    <main className="screen screen--start">
      <div className="start__bg" aria-hidden>
        <Scene scene="cover" />
      </div>
      <div className="start__card">
        <Companion size={120} />
        <h1 className="start__title">{APP.name}</h1>
        <p className="start__tagline">{APP.tagline}</p>
        <button className="btn btn--big btn--primary" onClick={onGo}>
          Los geht's
        </button>
        <p className="start__privacy">
          Für Eltern: ohne Anmeldung, ohne Werbung. Sprache wird nicht aufgenommen – nur Text, und der bleibt auf diesem Gerät.{" "}
          <button className="linkbtn" onClick={onInfo}>
            Mehr dazu
          </button>
        </p>
      </div>
    </main>
  );
}
