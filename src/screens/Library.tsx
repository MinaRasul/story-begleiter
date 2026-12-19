import { HoldButton } from "../components/ParentGate";
import { Illustration } from "../components/Illustration";
import type { Book } from "../shared/types";

export function Library({ books, onPick, onBack, onParent }: { books: Book[]; onPick: (id: string) => void; onBack: () => void; onParent: () => void }) {
  return (
    <main className="screen screen--library">
      <header className="screenbar">
        <button className="btn btn--ghost" onClick={onBack} aria-label="Zurück">
          ← Zurück
        </button>
        <h1>Bücherregal</h1>
        <HoldButton className="hold--icon" label="👪" onDone={onParent} />
      </header>
      <div className="shelf">
        {books.map((b) => (
          <button key={b.id} className="cover" onClick={() => onPick(b.id)} aria-label={`${b.title} öffnen`}>
            <Illustration src={b.cover} scene={b.coverScene} alt={b.coverAlt} className="cover__img" />
            <span className="cover__title">{b.title}</span>
            <span className="cover__sub">{b.subtitle}</span>
          </button>
        ))}
        <div className="shelf__board" aria-hidden />
      </div>
    </main>
  );
}
