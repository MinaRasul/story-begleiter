import { useState } from "react";
import { BOOKS, getBook } from "./books";
import type { Mode } from "./shared/types";
import { AgeChoice } from "./screens/AgeChoice";
import { EndScreen } from "./screens/EndScreen";
import { Library } from "./screens/Library";
import { ParentArea } from "./screens/ParentArea";
import { ParentInfo } from "./screens/ParentInfo";
import { Reading } from "./screens/Reading";
import { Start } from "./screens/Start";

export type Screen =
  | { name: "start" }
  | { name: "library" }
  | { name: "age"; bookId: string }
  | { name: "reading"; bookId: string; mode: Mode; run: number }
  | { name: "end"; bookId: string; mode: Mode }
  | { name: "parent"; back: Screen }
  | { name: "info"; back: Screen };

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [childName, setChildName] = useState(() => localStorage.getItem("sb.childName") ?? "");
  const go = setScreen;

  const saveName = (n: string) => {
    const clean = n.replace(/[^\p{L} -]/gu, "").trim().split(/\s+/)[0]?.slice(0, 20) ?? "";
    setChildName(clean);
    if (clean) localStorage.setItem("sb.childName", clean);
    else localStorage.removeItem("sb.childName");
  };

  switch (screen.name) {
    case "start":
      return <Start onGo={() => go(BOOKS.length === 1 ? { name: "library" } : { name: "library" })} onInfo={() => go({ name: "info", back: screen })} />;
    case "library":
      return <Library books={BOOKS} onPick={(id) => go({ name: "age", bookId: id })} onBack={() => go({ name: "start" })} onParent={() => go({ name: "parent", back: screen })} />;
    case "age": {
      const book = getBook(screen.bookId)!;
      return (
        <AgeChoice
          book={book}
          childName={childName}
          onName={saveName}
          onPick={(mode) => go({ name: "reading", bookId: book.id, mode, run: Date.now() })}
          onBack={() => go({ name: "library" })}
        />
      );
    }
    case "reading": {
      const book = getBook(screen.bookId)!;
      return (
        <Reading
          key={screen.run}
          book={book}
          mode={screen.mode}
          childName={childName || undefined}
          onEnd={() => go({ name: "end", bookId: book.id, mode: screen.mode })}
          onRestart={() => go({ ...screen, run: Date.now() })}
          onExit={() => go({ name: "library" })}
          onParent={() => go({ name: "parent", back: { name: "age", bookId: book.id } })}
        />
      );
    }
    case "end": {
      const book = getBook(screen.bookId)!;
      return (
        <EndScreen
          book={book}
          onAgain={() => go({ name: "reading", bookId: book.id, mode: screen.mode, run: Date.now() })}
          onOtherBook={() => go({ name: "library" })}
          onOtherAge={() => go({ name: "age", bookId: book.id })}
          onParent={() => go({ name: "parent", back: screen })}
        />
      );
    }
    case "parent":
      return <ParentArea onBack={() => go(screen.back)} onInfo={() => go({ name: "info", back: screen })} onDeleted={() => setChildName("")} />;
    case "info":
      return <ParentInfo onBack={() => go(screen.back)} />;
  }
}
