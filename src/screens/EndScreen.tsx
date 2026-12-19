import { useEffect } from "react";
import { Companion } from "../components/Companion";
import { HoldButton } from "../components/ParentGate";
import { Illustration } from "../components/Illustration";
import type { Book } from "../shared/types";
import { ui } from "../state/ui";

export function EndScreen({ book, onAgain, onOtherBook, onOtherAge, onParent }: { book: Book; onAgain: () => void; onOtherBook: () => void; onOtherAge: () => void; onParent: () => void }) {
  useEffect(() => {
    ui.set({ face: book.bedtime ? "sleepy" : "happy", listening: false });
  }, [book]);
  const last = book.pages[book.pages.length - 1];
  return (
    <main className="screen screen--end">
      <div className="confetti" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 8) * 0.25}s` }}>
            ✦
          </span>
        ))}
      </div>
      <div className="endpage">
        <Illustration src={last.illustration} scene={last.scene} alt={last.alt} className="endpage__img" />
        <h1 className="endpage__title">Ende</h1>
        <p className="endpage__text">Das hast du toll gemacht!</p>
        <Companion size={110} />
      </div>
      <div className="endbtns">
        <button className="btn btn--big btn--primary" onClick={onAgain}>
          Nochmal
        </button>
        <button className="btn btn--big" onClick={onOtherBook}>
          Anderes Buch
        </button>
        <button className="btn btn--big" onClick={onOtherAge}>
          Anderes Alter
        </button>
      </div>
      <HoldButton className="hold--icon hold--corner" label="👪" onDone={onParent} />
    </main>
  );
}
