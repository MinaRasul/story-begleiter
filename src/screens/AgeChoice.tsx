import { useState } from "react";
import { Illustration } from "../components/Illustration";
import { MODES, type Book, type Mode } from "../shared/types";

const ICON: Record<Mode, string> = { bilderbuch: "🖼️", lesen: "📖", theater: "🎭" };
const HINT: Record<Mode, string> = {
  bilderbuch: "Ich lese vor, wir schauen Bilder an und erzählen zusammen.",
  lesen: "Ich lese vor, und du liest, was Fenna sagt.",
  theater: "Du spielst Fenna – Olli und der Mond spielen mit.",
};

export function AgeChoice({ book, childName, onName, onPick, onBack }: { book: Book; childName: string; onName: (n: string) => void; onPick: (m: Mode) => void; onBack: () => void }) {
  const [name, setName] = useState(childName);
  return (
    <main className="screen screen--age">
      <header className="screenbar">
        <button className="btn btn--ghost" onClick={onBack}>
          ← Bücherregal
        </button>
        <h1>{book.title}</h1>
        <span />
      </header>
      <div className="age__cover">
        <Illustration src={book.cover} scene={book.coverScene} alt={book.coverAlt} className="age__img" />
      </div>
      <h2 className="age__q">Wie alt bist du?</h2>
      <div className="agecards">
        {MODES.map((m) => (
          <button
            key={m.id}
            className={`agecard agecard--${m.id}`}
            onClick={() => {
              onName(name);
              onPick(m.id);
            }}
          >
            <span className="agecard__icon" aria-hidden>
              {ICON[m.id]}
            </span>
            <span className="agecard__age">{m.age}</span>
            <span className="agecard__name">{m.name}</span>
            <span className="agecard__hint">{HINT[m.id]}</span>
          </button>
        ))}
      </div>
      <label className="namefield">
        <span>Vorname (freiwillig)</span>
        <input
          value={name}
          maxLength={20}
          autoComplete="off"
          inputMode="text"
          placeholder="z. B. Mia"
          onChange={(e) => setName(e.target.value)}
          onBlur={() => onName(name)}
        />
        <small>Nur der Vorname. Er bleibt auf diesem Gerät.</small>
      </label>
    </main>
  );
}
