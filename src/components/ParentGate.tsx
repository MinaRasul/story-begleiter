import { useRef, useState } from "react";

/** Parent gate: hold for 3 seconds. Small children rarely do that by accident. */
export function HoldButton({ onDone, label, className, seconds = 3 }: { onDone: () => void; label: string; className?: string; seconds?: number }) {
  const [p, setP] = useState(0);
  const timer = useRef<number | null>(null);
  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    const t0 = Date.now();
    stop();
    timer.current = window.setInterval(() => {
      const v = (Date.now() - t0) / (seconds * 1000);
      if (v >= 1) {
        stop();
        onDone();
      } else setP(v);
    }, 50);
  };
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setP(0);
  };
  return (
    <button
      type="button"
      className={`hold ${className ?? ""}`}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`${label} – ${seconds} Sekunden gedrückt halten`}
      title={`${seconds} Sekunden gedrückt halten`}
      style={{ ["--p" as string]: p }}
    >
      <span className="hold__fill" />
      <span className="hold__label">{label}</span>
    </button>
  );
}
