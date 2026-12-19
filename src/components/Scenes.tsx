/**
 * Built-in painted scenes (SVG with a watercolour filter). They are shown when the painted
 * illustration files are not in public/books/<book>/. Same character design in every scene.
 */
import type { SceneId } from "../shared/types";

const C = {
  sky1: "#1d2a5b",
  sky2: "#3b3f86",
  sky3: "#6c5f9e",
  hill: "#1a2648",
  tree: "#223159",
  tree2: "#2b3b6a",
  moon: "#fbe7a1",
  moonGlow: "#fff4c4",
  fox: "#e8823a",
  foxDark: "#c4612a",
  white: "#fbf3e6",
  owl: "#8a5a3b",
  owlLight: "#c8a079",
  owlDark: "#5e3b26",
  eye: "#2a1d14",
  firefly: "#fff1a0",
};

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.sky1} />
        <stop offset="0.6" stopColor={C.sky2} />
        <stop offset="1" stopColor={C.sky3} />
      </linearGradient>
      <radialGradient id={`${id}-glow`}>
        <stop offset="0" stopColor={C.moonGlow} stopOpacity="0.85" />
        <stop offset="0.45" stopColor={C.moonGlow} stopOpacity="0.25" />
        <stop offset="1" stopColor={C.moonGlow} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-fly`}>
        <stop offset="0" stopColor={C.firefly} stopOpacity="1" />
        <stop offset="1" stopColor={C.firefly} stopOpacity="0" />
      </radialGradient>
      {/* watercolour: soft wobbly edges + paper grain */}
      <filter id={`${id}-wc`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feGaussianBlur in="d" stdDeviation="0.6" />
      </filter>
      <filter id={`${id}-paper`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2" />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.85  0 0 0 0.09 0" />
      </filter>
      <filter id={`${id}-soft`}>
        <feGaussianBlur stdDeviation="6" />
      </filter>
    </defs>
  );
}

function Stars({ seed = 1, count = 40 }: { seed?: number; count?: number }) {
  const stars = [];
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < count; i++) {
    const x = rnd() * 800;
    const y = rnd() * 300;
    const r = 0.8 + rnd() * 2;
    stars.push(<circle key={i} cx={x} cy={y} r={r} fill="#fff8dc" opacity={0.5 + rnd() * 0.5} className={i % 5 === 0 ? "twinkle-star" : undefined} />);
  }
  return <g>{stars}</g>;
}

function Tree({ x, h, w = 70, color = C.tree }: { x: number; h: number; w?: number; color?: string }) {
  const base = 600;
  return (
    <g>
      <rect x={x - 7} y={base - h * 0.35} width={14} height={h * 0.35} fill="#1b1f3a" />
      <path d={`M${x} ${base - h} L${x + w / 2} ${base - h * 0.55} L${x + w * 0.3} ${base - h * 0.55} L${x + w * 0.6} ${base - h * 0.25} L${x - w * 0.6} ${base - h * 0.25} L${x - w * 0.3} ${base - h * 0.55} L${x - w / 2} ${base - h * 0.55} Z`} fill={color} />
    </g>
  );
}

function Ground({ id }: { id: string }) {
  return (
    <g filter={`url(#${id}-wc)`}>
      <path d="M0 470 Q 200 430 400 465 T 800 450 L800 600 L0 600Z" fill={C.hill} />
      <path d="M0 520 Q 250 490 520 515 T 800 505 L800 600 L0 600Z" fill="#253463" />
    </g>
  );
}

export function Moon({ x, y, r, mood = "happy", glow = true, id }: { x: number; y: number; r: number; mood?: "happy" | "sad" | "sleepy" | "joy"; glow?: boolean; id: string }) {
  const eyeY = y - r * 0.12;
  return (
    <g>
      {glow && <circle cx={x} cy={y} r={r * 2.6} fill={`url(#${id}-glow)`} />}
      <circle cx={x} cy={y} r={r} fill={C.moon} />
      <circle cx={x - r * 0.35} cy={y + r * 0.35} r={r * 0.12} fill="#efd88a" opacity="0.7" />
      <circle cx={x + r * 0.4} cy={y - r * 0.45} r={r * 0.08} fill="#efd88a" opacity="0.7" />
      {/* cheeks */}
      <circle cx={x - r * 0.48} cy={y + r * 0.18} r={r * 0.14} fill="#f6b8a0" opacity="0.6" />
      <circle cx={x + r * 0.48} cy={y + r * 0.18} r={r * 0.14} fill="#f6b8a0" opacity="0.6" />
      {mood === "sad" ? (
        <>
          <path d={`M${x - r * 0.42} ${eyeY} q ${r * 0.14} ${-r * 0.1} ${r * 0.28} 0`} stroke={C.eye} strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
          <path d={`M${x + r * 0.14} ${eyeY} q ${r * 0.14} ${-r * 0.1} ${r * 0.28} 0`} stroke={C.eye} strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
          <path d={`M${x - r * 0.2} ${y + r * 0.42} q ${r * 0.2} ${-r * 0.14} ${r * 0.4} 0`} stroke={C.eye} strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
          <path d={`M${x - r * 0.3} ${eyeY + r * 0.1} q -6 18 0 24 q 6 -6 0 -24`} fill="#a9d8ff" />
        </>
      ) : mood === "sleepy" ? (
        <>
          <path d={`M${x - r * 0.42} ${eyeY} q ${r * 0.14} ${r * 0.12} ${r * 0.28} 0`} stroke={C.eye} strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
          <path d={`M${x + r * 0.14} ${eyeY} q ${r * 0.14} ${r * 0.12} ${r * 0.28} 0`} stroke={C.eye} strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
          <path d={`M${x - r * 0.22} ${y + r * 0.3} q ${r * 0.22} ${r * 0.2} ${r * 0.44} 0`} stroke={C.eye} strokeWidth={r * 0.06} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx={x - r * 0.28} cy={eyeY} rx={r * 0.08} ry={r * (mood === "joy" ? 0.05 : 0.11)} fill={C.eye} />
          <ellipse cx={x + r * 0.28} cy={eyeY} rx={r * 0.08} ry={r * (mood === "joy" ? 0.05 : 0.11)} fill={C.eye} />
          <path d={`M${x - r * 0.25} ${y + r * 0.28} q ${r * 0.25} ${r * (mood === "joy" ? 0.32 : 0.22)} ${r * 0.5} 0`} stroke={C.eye} strokeWidth={r * 0.06} fill={mood === "joy" ? "#e98d7a" : "none"} strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** Fenna: small orange fox girl, white chest and tail tip, big kind eyes. */
export function Fenna({ x, y, s = 1, pose = "sit", look = "up" }: { x: number; y: number; s?: number; pose?: "sit" | "jump" | "sleep"; look?: "up" | "side" }) {
  if (pose === "sleep") {
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx="0" cy="0" rx="62" ry="32" fill={C.fox} />
        <path d="M40 10 Q 95 0 70 -35 Q 60 -10 20 -5Z" fill={C.fox} />
        <path d="M70 -35 Q 82 -22 76 -12 Q 66 -20 70 -35Z" fill={C.white} />
        <circle cx="-38" cy="-12" r="28" fill={C.fox} />
        <path d="M-58 -32 L-62 -62 L-42 -38Z" fill={C.fox} />
        <path d="M-30 -38 L-18 -64 L-14 -34Z" fill={C.fox} />
        <path d="M-56 -36 L-58 -54 L-47 -40Z" fill="#5a2c17" />
        <ellipse cx="-48" cy="0" rx="18" ry="12" fill={C.white} />
        <path d="M-50 -14 q 6 4 12 0" stroke={C.eye} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M-32 -14 q 6 4 12 0" stroke={C.eye} strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="-64" cy="-4" r="4" fill={C.eye} />
      </g>
    );
  }
  const up = look === "up" ? -6 : 0;
  const jump = pose === "jump";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* tail */}
      <path d={jump ? "M28 10 Q 95 -40 70 -90 Q 50 -40 15 -10Z" : "M25 30 Q 100 20 85 -40 Q 60 10 15 10Z"} fill={C.fox} />
      <path d={jump ? "M70 -90 Q 85 -70 76 -58 Q 64 -70 70 -90Z" : "M85 -40 Q 96 -20 88 -10 Q 76 -22 85 -40Z"} fill={C.white} />
      {/* body */}
      <ellipse cx="0" cy="12" rx="36" ry="46" fill={C.fox} />
      <ellipse cx="0" cy="22" rx="20" ry="32" fill={C.white} />
      {/* legs */}
      {jump ? (
        <>
          <path d="M-22 40 l -18 22" stroke={C.foxDark} strokeWidth="12" strokeLinecap="round" />
          <path d="M22 40 l 18 22" stroke={C.foxDark} strokeWidth="12" strokeLinecap="round" />
          <path d="M-28 -8 l -26 -30" stroke={C.fox} strokeWidth="11" strokeLinecap="round" />
          <path d="M28 -8 l 26 -30" stroke={C.fox} strokeWidth="11" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="-16" cy="56" rx="11" ry="7" fill={C.foxDark} />
          <ellipse cx="16" cy="56" rx="11" ry="7" fill={C.foxDark} />
        </>
      )}
      {/* head */}
      <g transform={`translate(0 ${-48 + up})`}>
        <path d="M-30 -14 L-36 -58 L-8 -30Z" fill={C.fox} />
        <path d="M30 -14 L36 -58 L8 -30Z" fill={C.fox} />
        <path d="M-28 -20 L-32 -48 L-14 -30Z" fill="#5a2c17" />
        <path d="M28 -20 L32 -48 L14 -30Z" fill="#5a2c17" />
        <ellipse cx="0" cy="0" rx="36" ry="32" fill={C.fox} />
        <path d="M-34 6 Q 0 44 34 6 Q 16 22 0 22 Q -16 22 -34 6Z" fill={C.white} />
        {/* big kind eyes */}
        <ellipse cx="-14" cy={-4 + up / 2} rx="8" ry={jump ? 4 : 10} fill={C.eye} />
        <ellipse cx="14" cy={-4 + up / 2} rx="8" ry={jump ? 4 : 10} fill={C.eye} />
        {!jump && (
          <>
            <circle cx="-11" cy={-8 + up / 2} r="3" fill="#fff" />
            <circle cx="17" cy={-8 + up / 2} r="3" fill="#fff" />
          </>
        )}
        <ellipse cx="0" cy="14" rx="5" ry="4" fill={C.eye} />
        <path d="M-6 20 q 6 6 12 0" stroke={C.eye} strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="-24" cy="10" r="5" fill="#f3a08a" opacity="0.6" />
        <circle cx="24" cy="10" r="5" fill="#f3a08a" opacity="0.6" />
      </g>
    </g>
  );
}

/** Olli: round friendly brown owl with big eyes and ear tufts. */
export function Olli({ x, y, s = 1, flap = false }: { x: number; y: number; s?: number; flap?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {flap ? (
        <>
          <path d="M-38 -5 Q -95 -60 -70 10 Q -55 10 -36 15Z" fill={C.owlDark} />
          <path d="M38 -5 Q 95 -60 70 10 Q 55 10 36 15Z" fill={C.owlDark} />
        </>
      ) : (
        <>
          <ellipse cx="-38" cy="10" rx="14" ry="30" fill={C.owlDark} />
          <ellipse cx="38" cy="10" rx="14" ry="30" fill={C.owlDark} />
        </>
      )}
      <ellipse cx="0" cy="0" rx="44" ry="50" fill={C.owl} />
      <ellipse cx="0" cy="18" rx="28" ry="30" fill={C.owlLight} />
      <path d="M-14 14 q 4 4 8 0 M6 14 q 4 4 8 0 M-6 26 q 4 4 8 0 M-14 36 q 4 4 8 0 M6 36 q 4 4 8 0" stroke={C.owl} strokeWidth="2" fill="none" />
      {/* tufts */}
      <path d="M-34 -36 L-40 -66 L-16 -44Z" fill={C.owl} />
      <path d="M34 -36 L40 -66 L16 -44Z" fill={C.owl} />
      {/* eyes */}
      <circle cx="-17" cy="-18" r="17" fill="#fdf1d6" />
      <circle cx="17" cy="-18" r="17" fill="#fdf1d6" />
      <circle cx="-17" cy="-18" r="10" fill={C.eye} />
      <circle cx="17" cy="-18" r="10" fill={C.eye} />
      <circle cx="-13" cy="-22" r="3.5" fill="#fff" />
      <circle cx="21" cy="-22" r="3.5" fill="#fff" />
      <path d="M-6 -4 L0 8 L6 -4Z" fill="#e8a83a" />
      <path d="M-14 50 l -4 8 M-8 50 l 0 9 M8 50 l 0 9 M14 50 l 4 8" stroke="#e8a83a" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function Den({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx="110" ry="70" fill="#2b2f55" />
      <ellipse cx={x} cy={y + 18} rx="52" ry="40" fill="#141831" />
      <path d={`M${x - 120} ${y + 40} q 40 -20 80 -4`} stroke="#3e4d7d" strokeWidth="8" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Fireflies({ id, n = 9, seed = 3 }: { id: string; n?: number; seed?: number }) {
  let s = seed * 7919;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} className="firefly" style={{ animationDelay: `${(i * 0.37) % 3}s` }} cx={120 + rnd() * 560} cy={180 + rnd() * 260} r={9} fill={`url(#${id}-fly)`} />
      ))}
    </g>
  );
}

function Branch({ d, w = 14 }: { d: string; w?: number }) {
  return <path d={d} stroke="#2e2a3f" strokeWidth={w} fill="none" strokeLinecap="round" />;
}

function Body({ scene, id }: { scene: SceneId; id: string }) {
  switch (scene) {
    case "cover":
      return (
        <>
          <Stars seed={7} />
          <Moon id={id} x={560} y={170} r={70} mood="happy" />
          <g filter={`url(#${id}-wc)`}>
            <Tree x={70} h={360} w={110} />
            <Tree x={740} h={330} w={100} color={C.tree2} />
          </g>
          <Ground id={id} />
          <Fenna x={330} y={470} s={1.15} />
          <Olli x={460} y={480} s={0.8} />
        </>
      );
    case "s1":
      return (
        <>
          <Stars seed={1} count={55} />
          <g filter={`url(#${id}-wc)`}>
            <Tree x={90} h={380} w={120} />
            <Tree x={200} h={300} w={90} color={C.tree2} />
            <Tree x={700} h={360} w={110} />
          </g>
          <Ground id={id} />
          <Den x={520} y={500} />
          <Fenna x={390} y={480} s={1.05} />
        </>
      );
    case "s2":
      return (
        <>
          <Stars seed={2} count={30} />
          <g filter={`url(#${id}-wc)`}>
            <Tree x={120} h={420} w={130} />
            <rect x="585" y="40" width="40" height="560" fill="#2a2440" />
            <Branch d="M600 240 Q 520 230 430 250" w={18} />
          </g>
          <Ground id={id} />
          <Olli x={490} y={196} s={0.95} />
          <Fenna x={300} y={480} s={1} />
          <Fireflies id={id} />
        </>
      );
    case "s3":
      return (
        <>
          <Stars seed={3} count={35} />
          <g filter={`url(#${id}-wc)`}>
            <rect x="380" y="60" width="56" height="560" fill="#2a2440" />
          </g>
          <Moon id={id} x={410} y={170} r={68} mood="sad" />
          <g filter={`url(#${id}-wc)`}>
            <Branch d="M410 320 Q 330 230 300 120" w={16} />
            <Branch d="M420 300 Q 500 220 530 110" w={16} />
            <Branch d="M330 200 Q 380 170 400 110" w={9} />
            <Branch d="M500 190 Q 450 160 440 100" w={9} />
          </g>
          <Ground id={id} />
          <Fenna x={240} y={490} s={0.9} />
          <Olli x={600} y={430} s={0.75} />
        </>
      );
    case "s4":
      return (
        <>
          <Stars seed={4} count={45} />
          <g filter={`url(#${id}-wc)`}>
            <rect x="120" y="140" width="46" height="460" fill="#2a2440" />
            <Branch d="M140 300 Q 220 240 260 180" w={12} />
          </g>
          <Moon id={id} x={500} y={130} r={74} mood="joy" />
          <g opacity="0.85">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <path key={i} className="sparkle" style={{ animationDelay: `${i * 0.2}s` }} d={`M${330 + i * 55} ${250 + (i % 3) * 30} l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z`} fill="#fff4c4" />
            ))}
          </g>
          <Ground id={id} />
          <Fenna x={330} y={440} s={1} pose="jump" />
          <Olli x={540} y={400} s={0.8} flap />
        </>
      );
    case "s5":
      return (
        <>
          <Stars seed={5} count={50} />
          <Moon id={id} x={600} y={140} r={80} mood="sleepy" />
          <g filter={`url(#${id}-wc)`}>
            <Tree x={80} h={340} w={110} />
          </g>
          <Ground id={id} />
          <Den x={330} y={500} />
          <Fenna x={480} y={530} s={0.95} pose="sleep" />
        </>
      );
  }
}

export function Scene({ scene, title }: { scene: SceneId; title?: string }) {
  const id = `sc-${scene}`;
  return (
    <svg viewBox="0 0 800 600" className="scene" role="img" aria-label={title} preserveAspectRatio="xMidYMid slice">
      <Defs id={id} />
      <rect width="800" height="600" fill={`url(#${id}-sky)`} />
      <g opacity="0.25" filter={`url(#${id}-soft)`}>
        <ellipse cx="200" cy="140" rx="200" ry="40" fill="#8e7cc3" />
        <ellipse cx="640" cy="260" rx="220" ry="36" fill="#8e7cc3" />
      </g>
      <Body scene={scene} id={id} />
      <rect width="800" height="600" filter={`url(#${id}-paper)`} />
    </svg>
  );
}
