import { ui } from "../state/ui";

/** The round companion device: dark screen, soft rim, a simple friendly face. */
export function Companion({ size = 170 }: { size?: number }) {
  const face = ui.use((s) => s.face);
  const level = ui.use((s) => s.level);
  const listening = ui.use((s) => s.listening);

  const mouthOpen = face === "talking" ? 3 + level * 22 : 0;
  const eyesUp = face === "thinking" ? -8 : 0;
  const happy = face === "happy";
  const sleepy = face === "sleepy";

  return (
    <div className={`device device--${face}${listening && face !== "listening" ? " device--listening" : ""}`} style={{ width: size, height: size }} aria-label={`Begleiter: ${labels[face]}`} role="img">
      <div className="device__ring" />
      <svg viewBox="0 0 200 200" className="device__screen">
        <defs>
          <radialGradient id="dev-bg" cx="50%" cy="40%">
            <stop offset="0" stopColor="#1e2547" />
            <stop offset="1" stopColor="#0b0f22" />
          </radialGradient>
          <filter id="dev-glow">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="100" cy="100" r="100" fill="url(#dev-bg)" />
        <g filter="url(#dev-glow)" fill="#ffe7a8" stroke="#ffe7a8">
          {happy || sleepy ? (
            <>
              <path d={sleepy ? "M52 86 q 16 12 32 0" : "M52 92 q 16 -18 32 0"} strokeWidth="7" fill="none" strokeLinecap="round" />
              <path d={sleepy ? "M116 86 q 16 12 32 0" : "M116 92 q 16 -18 32 0"} strokeWidth="7" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <g className="device__eyes" style={{ transform: `translateY(${eyesUp}px)` }}>
              <ellipse cx="68" cy="86" rx="11" ry="15" stroke="none" />
              <ellipse cx="132" cy="86" rx="11" ry="15" stroke="none" />
            </g>
          )}
          {face === "talking" ? (
            <ellipse cx="100" cy="138" rx={16 + level * 4} ry={mouthOpen / 2 + 2} stroke="none" />
          ) : face === "listening" ? (
            <ellipse cx="100" cy="138" rx="7" ry="5" stroke="none" />
          ) : (
            <path d={sleepy ? "M88 136 q 12 6 24 0" : "M80 132 q 20 18 40 0"} strokeWidth="6" fill="none" strokeLinecap="round" />
          )}
          {face === "thinking" && (
            <g stroke="none" className="device__dots">
              <circle cx="80" cy="168" r="4" />
              <circle cx="100" cy="168" r="4" />
              <circle cx="120" cy="168" r="4" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}

const labels = {
  idle: "wartet",
  talking: "spricht",
  listening: "hört zu",
  thinking: "überlegt",
  happy: "freut sich",
  sleepy: "ist müde",
} as const;
