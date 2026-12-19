import { useEffect, useRef, useState } from "react";
import { displayWords } from "../shared/conversation";
import { readTogether, type Book as BookT, type Mode, type Page } from "../shared/types";
import { ui } from "../state/ui";
import { Illustration } from "./Illustration";

export function useSinglePage() {
  const q = "(max-width: 760px), (orientation: portrait) and (max-width: 900px)";
  const [single, setSingle] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setSingle(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return single;
}

/** The line the child reads: words light up as they are recognised. */
function ReadLine({ text, active }: { text: string; active: boolean }) {
  const rl = ui.use((s) => s.readLine);
  const on = active && rl?.text === text;
  const words = displayWords(text);
  return (
    <p className={`readline${on ? " readline--active" : ""}`} aria-live="polite">
      {words.map((w, i) => (
        <span key={i} className={`rw${on && rl!.matched[i] ? " rw--ok" : ""}${on && rl!.helped[i] && !rl!.matched[i] ? " rw--help" : ""}`}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}

function PageNo({ n }: { n: number }) {
  return <span className="page__no">{n}</span>;
}

function ScriptView({ book, page, compact }: { book: BookT; page: Page; compact?: boolean }) {
  const idx = ui.use((s) => s.scriptIndex);
  const pageIndex = ui.use((s) => s.pageIndex);
  const current = book.pages[pageIndex] === page;
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    ref.current?.querySelector(".sl--on")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [idx]);
  return (
    <ol className={`script${compact ? " script--compact" : ""}`} ref={ref}>
      {page.script.map((l, k) => {
        const on = current && idx === k;
        if (l.kind === "improv")
          return (
            <li key={k} className={`sl sl--improv${on ? " sl--on" : ""}`}>
              <span className="sl__who">Du erfindest</span>
              <span className="sl__text">{l.prompt}</span>
            </li>
          );
        const child = l.speaker === book.childRole;
        const name = book.characters[l.speaker]?.name ?? l.speaker;
        return (
          <li key={k} className={`sl${child ? " sl--child" : ""}${on ? " sl--on" : ""}`}>
            <span className="sl__who">{child ? `${name} (du)` : name}</span>
            {child ? <ReadLine text={l.text} active={on} /> : <span className="sl__text">{l.text}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function LeftPage({ book, mode, i }: { book: BookT; mode: Mode; i: number }) {
  const page = book.pages[i];
  if (mode === "theater")
    return (
      <div className="page page--left page--theater">
        <Illustration src={page.illustration} scene={page.scene} alt={page.alt} className="illu--header" />
        <h3 className="scene-title">Szene {i + 1}</h3>
        <p className="bridge">{page.bridge}</p>
        <PageNo n={i * 2 + 1} />
      </div>
    );
  return (
    <div className={`page page--left page--${mode}`}>
      <Illustration src={page.illustration} scene={page.scene} alt={page.alt} className="illu--full" />
      <PageNo n={i * 2 + 1} />
    </div>
  );
}

function RightPage({ book, mode, i }: { book: BookT; mode: Mode; i: number }) {
  const page = book.pages[i];
  if (mode === "theater")
    return (
      <div className="page page--right page--theater">
        <ScriptView book={book} page={page} />
        <PageNo n={i * 2 + 2} />
      </div>
    );
  if (mode === "bilderbuch")
    return (
      <div className="page page--right page--bilderbuch">
        <Illustration src={page.illustration} scene={page.scene} alt="" className="illu--full illu--mirror" />
        <p className="booktext booktext--small">{page.text}</p>
        <PageNo n={i * 2 + 2} />
      </div>
    );
  const rt = readTogether(book, page);
  return (
    <div className="page page--right page--lesen">
      <p className="booktext booktext--large">{page.text}</p>
      {rt && (
        <div className="readbox">
          <span className="readbox__who">{book.characters[book.childRole].name} sagt:</span>
          <ReadLine text={rt.childLine} active />
        </div>
      )}
      <PageNo n={i * 2 + 2} />
    </div>
  );
}

function SinglePage({ book, mode, i }: { book: BookT; mode: Mode; i: number }) {
  const page = book.pages[i];
  const rt = readTogether(book, page);
  return (
    <div className={`page page--single page--${mode}`}>
      {mode === "theater" ? (
        <>
          <Illustration src={page.illustration} scene={page.scene} alt={page.alt} className="illu--header" />
          <p className="bridge">
            <b>Szene {i + 1}.</b> {page.bridge}
          </p>
          <ScriptView book={book} page={page} compact />
        </>
      ) : (
        <>
          <Illustration src={page.illustration} scene={page.scene} alt={page.alt} className={mode === "bilderbuch" ? "illu--big" : "illu--half"} />
          <p className={`booktext ${mode === "bilderbuch" ? "booktext--small" : "booktext--large"}`}>{page.text}</p>
          {mode === "lesen" && rt && (
            <div className="readbox">
              <span className="readbox__who">{book.characters[book.childRole].name} sagt:</span>
              <ReadLine text={rt.childLine} active />
            </div>
          )}
        </>
      )}
      <PageNo n={i + 1} />
    </div>
  );
}

/** The open book on the desk, with page-turn animation. */
export function Book({ book, mode }: { book: BookT; mode: Mode }) {
  const single = useSinglePage();
  const pageIndex = ui.use((s) => s.pageIndex);
  const turning = ui.use((s) => s.turning);
  const [from, setFrom] = useState(pageIndex);
  useEffect(() => {
    if (!turning) setFrom(pageIndex);
  }, [turning, pageIndex]);
  const to = turning ? Math.min(from + 1, book.pages.length - 1) : pageIndex;

  if (single)
    return (
      <div className={`book book--single book--${mode}`}>
        <div className="book__edges" />
        <SinglePage book={book} mode={mode} i={turning ? to : pageIndex} />
        {turning ? (
          <div className="leaf leaf--single" key={`leaf-${from}`}>
            <div className="leaf__front">
              <SinglePage book={book} mode={mode} i={from} />
            </div>
            <div className="leaf__back" />
          </div>
        ) : null}
      </div>
    );

  return (
    <div className={`book book--spread book--${mode}`}>
      <div className="book__edges book__edges--left" />
      <div className="book__edges book__edges--right" />
      <div className="spread">
        <LeftPage book={book} mode={mode} i={pageIndex} />
        <RightPage book={book} mode={mode} i={turning ? to : pageIndex} />
        <div className="spine" />
      </div>
      {turning ? (
        <div className="leaf" key={`leaf-${from}`}>
          <div className="leaf__front">
            <RightPage book={book} mode={mode} i={from} />
          </div>
          <div className="leaf__back">
            <LeftPage book={book} mode={mode} i={to} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
