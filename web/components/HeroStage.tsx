"use client";

// HeroStage: the headline in a reserved column, and a layered SVG scene in
// its own column, set in CSS 3D perspective.
//
// The no-overlap guarantee is structural, not a z-index trick:
// - A grid gives the text and the scene separate tracks: one column each on
//   lg and up, separate rows (text first) below lg. The scene never sits
//   under the headline at any width.
// - The scene's stage clips (overflow: clip), and every layer is inset from
//   the stage edge by more than its worst-case parallax + perspective growth,
//   so even the raw transformed layer boxes stay inside the stage.
// - tests/hero-layout.spec.ts measures this at five viewports, at rest, with
//   the pointer in each corner, and part-way through the scroll.
//
// The 3D feel: the scene is a stack of absolutely positioned SVG layers
// inside a preserve-3d group. Each layer sits at its own translateZ depth and
// moves by depth-weighted parallax, so near layers travel further than far
// ones. The whole group tilts with the pointer (springs) and leans back as
// the hero scrolls away (useScroll -> useTransform -> useSpring).
// Reduced motion: the scene keeps its three-quarter pose and depth, and
// nothing follows the pointer or the scroll.

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

/* ---------- pose ---------- */
const BASE_X = 14; // degrees: looking slightly down onto the desk
const BASE_Y = -16; // degrees: a three-quarter turn
const POINTER_TILT = 7; // extra degrees at the stage edge
const SCROLL_LEAN = 12; // extra rotateX as the hero leaves
const PERSPECTIVE = 1100;

/* layers, far to near. inset is a % of the stage on every side. */
type LayerProps = { uid: string };
const LAYERS: { key: string; depth: number; inset: string; Art: ComponentType<LayerProps> }[] = [
  { key: "plane", depth: 0, inset: "6%", Art: PlaneArt },
  { key: "spike", depth: 20, inset: "11%", Art: SpikeArt },
  { key: "tin", depth: 34, inset: "11%", Art: TinArt },
  { key: "basket", depth: 48, inset: "12%", Art: BasketArt },
  { key: "card", depth: 62, inset: "12%", Art: CardArt },
];

function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFine(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return fine;
}

export type HeroStageProps = {
  kicker: string;
  title: ReactNode;
  lede: ReactNode;
  actions?: ReactNode;
  caption?: ReactNode;
};

export function HeroStage({ kicker, title, lede, actions, caption }: HeroStageProps) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const live = !reduce;
  const [ready, setReady] = useState(false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  // pointer, -0.5 .. 0.5 across the stage
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spx = useSpring(px, { stiffness: 80, damping: 18, mass: 0.9 });
  const spy = useSpring(py, { stiffness: 80, damping: 18, mass: 0.9 });

  // scroll: 0 with the hero at the top, 1 once it has left
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const sp = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.0005 });

  const rotateX = useTransform([sp, spy], ([s, y]: number[]) =>
    live ? BASE_X + s * SCROLL_LEAN - y * POINTER_TILT : BASE_X,
  );
  const rotateY = useTransform(spx, (x) => (live ? BASE_Y + x * POINTER_TILT * 1.4 : BASE_Y));

  // ready marker for tests and for anything that waits on the entrance
  useEffect(() => {
    if (reduce) {
      setReady(true);
      return;
    }
    const t = window.setTimeout(() => setReady(true), 2400); // fallback
    return () => window.clearTimeout(t);
  }, [reduce]);

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!fine || !live || e.pointerType === "touch") return;
    const r = stage.current?.getBoundingClientRect();
    if (!r) return;
    px.set(Math.max(-0.5, Math.min(0.5, (e.clientX - (r.left + r.width / 2)) / r.width)));
    py.set(Math.max(-0.5, Math.min(0.5, (e.clientY - (r.top + r.height / 2)) / r.height)));
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <section
      ref={section}
      data-hero
      aria-labelledby={`${uid}-title`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative pb-16 pt-28 sm:pb-20 sm:pt-32 lg:flex lg:min-h-[min(100svh,60rem)] lg:items-center lg:pb-24 lg:pt-28"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-y-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-x-12">
        {/* the reserved text column */}
        <div className="relative z-10 min-w-0 lg:col-span-6">
          <p className="kicker rise-in flex items-center gap-2.5" style={{ "--d": "0s" } as CSSProperties}>
            <span aria-hidden className="h-px w-6 bg-brass" />
            {kicker}
          </p>
          <h1
            id={`${uid}-title`}
            data-hero-headline
            className="rise-in mt-5 font-display text-display text-ink hyphens-auto break-words [&_em]:text-navy-600"
            style={{ "--d": "0.06s" } as CSSProperties}
          >
            {title}
          </h1>
          <div
            className="rise-in mt-6 max-w-[34rem] text-[1.05rem] leading-relaxed text-ink-soft sm:text-lg"
            style={{ "--d": "0.16s" } as CSSProperties}
          >
            {lede}
          </div>
          {actions && (
            <div className="rise-in mt-8 flex flex-wrap items-center gap-3" style={{ "--d": "0.24s" } as CSSProperties}>
              {actions}
            </div>
          )}
        </div>

        {/* the scene column */}
        <figure className="relative m-0 min-w-0 lg:col-span-6">
          <div
            ref={stage}
            data-hero-stage
            data-ready={ready}
            aria-hidden
            className="relative mx-auto aspect-square w-full max-w-[34rem] overflow-clip lg:max-w-none"
            style={{ perspective: `${PERSPECTIVE}px`, perspectiveOrigin: "50% 45%" }}
          >
            {/* soft light behind the scene */}
            <div className="pointer-events-none absolute inset-[10%] rounded-full bg-[radial-gradient(closest-side,rgb(var(--glow-rgb)/0.16),transparent)] blur-2xl" />
            <motion.div
              className="absolute inset-0"
              style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
            >
              {LAYERS.map((l, i) => (
                <Layer
                  key={l.key}
                  depth={l.depth}
                  inset={l.inset}
                  index={i}
                  live={live}
                  spx={spx}
                  spy={spy}
                  sp={sp}
                  onEntered={i === LAYERS.length - 1 ? () => setReady(true) : undefined}
                >
                  <l.Art uid={`${uid}-${l.key}`} />
                </Layer>
              ))}
            </motion.div>
          </div>
          {caption && (
            <figcaption className="mt-3 flex items-baseline gap-3 border-t border-hairline pt-3 font-mono text-[0.72rem] uppercase tracking-[0.12em] text-ink-faint">
              {caption}
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}

function Layer({
  depth,
  inset,
  index,
  live,
  spx,
  spy,
  sp,
  onEntered,
  children,
}: {
  depth: number;
  inset: string;
  index: number;
  live: boolean;
  spx: MotionValue<number>;
  spy: MotionValue<number>;
  sp: MotionValue<number>;
  onEntered?: () => void;
  children: ReactNode;
}) {
  // near layers travel further: parallax is proportional to depth
  const x = useTransform(spx, (v) => (live ? v * depth * 0.32 : 0));
  const y = useTransform([spy, sp], ([v, s]: number[]) => (live ? v * depth * 0.28 - s * depth * 0.5 : 0));
  return (
    <motion.div
      className="absolute"
      style={{ inset, x, y, z: depth, transformStyle: "preserve-3d" }}
    >
      {/* CSS entrance (scene-in): visible without script, instant under reduced motion */}
      <svg
        data-hero-layer
        viewBox="0 0 400 400"
        preserveAspectRatio="xMidYMid meet"
        className="scene-in block size-full overflow-visible"
        style={{ "--d": `${0.25 + index * 0.09}s` } as CSSProperties}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) onEntered?.();
        }}
      >
        {children}
      </svg>
    </motion.div>
  );
}

/* ------------------------------------------------------------------
   The scene: a petty cash still life on a drafting plane. Original artwork, drawn in a
   400 x 400 box per layer. Colours come from the theme via classes.
   ------------------------------------------------------------------ */

function PlaneArt({ uid }: LayerProps) {
  const vp = { x: 200, y: 36 }; // vanishing point
  const floorTop = 150;
  const verticals = Array.from({ length: 11 }, (_, i) => 0 + i * 40);
  const rows = [158, 172, 190, 214, 244, 282, 330, 388];
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-fade`} cx="50%" cy="62%" r="55%">
          <stop offset="0%" stopColor="#fff" stopOpacity="1" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${uid}-mask`}>
          <rect width="400" height="400" fill={`url(#${uid}-fade)`} />
        </mask>
        <clipPath id={`${uid}-floor`}>
          <rect x="0" y={floorTop} width="400" height={400 - floorTop} />
        </clipPath>
      </defs>
      <g mask={`url(#${uid}-mask)`} clipPath={`url(#${uid}-floor)`} className="stroke-navy-400" fill="none">
        {verticals.map((bx) => (
          <line key={bx} x1={vp.x} y1={vp.y} x2={bx} y2={400} strokeWidth="0.8" strokeOpacity="0.55" />
        ))}
        {rows.map((y) => (
          <line key={y} x1="0" y1={y} x2="400" y2={y} strokeWidth="0.8" strokeOpacity="0.55" />
        ))}
      </g>
      {/* horizon hairline */}
      <line x1="40" x2="360" y1={floorTop} y2={floorTop} className="stroke-navy-300" strokeWidth="0.8" strokeOpacity="0.6" />
    </g>
  );
}

/* A spike file with the day's receipts, one curling off the top. */
function SpikeArt({ uid }: LayerProps) {
  const lines = [0, 1, 2, 3, 4, 5];
  return (
    <g>
      <defs>
        <filter id={`${uid}-blur`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse cx="292" cy="236" rx="44" ry="9" className="fill-navy-800" opacity="0.16" filter={`url(#${uid}-blur)`} />
      <ellipse cx="292" cy="230" rx="30" ry="8" className="fill-navy-700" />
      <rect x="290.5" y="70" width="3" height="160" rx="1.5" className="fill-navy-500" />
      <g className="drift drift-slow">
        {/* stacked receipts pierced by the spike */}
        <path d="M256 206 L330 200 L334 214 L260 220 Z" fill="#fbfaf7" className="stroke-hairline-strong" strokeWidth="0.8" />
        <path d="M252 192 L328 190 L330 203 L254 206 Z" className="fill-paper-raised stroke-hairline" strokeWidth="0.8" />
        {/* the top receipt curls up and away */}
        <path
          d="M258 178 L326 176 C 332 150, 340 126, 358 104 L 300 96 C 286 120, 268 150, 258 178 Z"
          fill="#fbfaf7"
          className="stroke-hairline-strong"
          strokeWidth="0.9"
        />
        {lines.map((i) => (
          <path
            key={i}
            d={`M${270 + i * 3.4} ${166 - i * 11} L${318 + i * 4.2} ${164 - i * 11.4}`}
            className={i === 0 ? "stroke-navy-500" : "stroke-hairline-strong"}
            strokeWidth={i === 0 ? 2 : 1.4}
            strokeLinecap="round"
          />
        ))}
        <path d="M300 104 L342 108" className="stroke-brass" strokeWidth="2" strokeLinecap="round" />
      </g>
      <circle cx="292" cy="70" r="3" className="fill-navy-400" />
    </g>
  );
}

/* The petty cash tin, lid open, notes inside. */
function TinArt({ uid }: LayerProps) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="[stop-color:var(--color-navy-600)]" />
          <stop offset="100%" className="[stop-color:var(--color-navy-800)]" />
        </linearGradient>
        <linearGradient id={`${uid}-lid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" className="[stop-color:var(--color-navy-400)]" />
          <stop offset="100%" className="[stop-color:var(--color-navy-700)]" />
        </linearGradient>
        <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <ellipse cx="176" cy="300" rx="104" ry="15" className="fill-navy-800" opacity="0.2" filter={`url(#${uid}-soft)`} />
      <g className="drift drift-slow" style={{ animationDelay: "-3s" }}>
        {/* open lid, hinged at the back edge */}
        <path d="M92 198 L252 182 L236 118 L84 134 Z" fill={`url(#${uid}-lid)`} />
        <path d="M100 190 L244 176 L230 126 L92 140 Z" fill="none" className="stroke-navy-300" strokeOpacity="0.5" strokeWidth="1" />
        {/* inside: a stack of notes and the float slip */}
        <path d="M96 200 L256 184 L264 196 L104 214 Z" className="fill-navy-800" />
        <path d="M116 204 L210 194 L214 202 L120 212 Z" className="fill-brass-wash" />
        <path d="M122 198 L208 189 L211 196 L125 205 Z" fill="#fbfaf7" className="stroke-hairline" strokeWidth="0.6" />
        {/* body */}
        <path d="M96 200 L256 184 L262 270 L102 292 Z" fill={`url(#${uid}-body)`} />
        <path d="M256 184 L280 196 L284 280 L262 270 Z" className="fill-navy-800" />
        <path d="M96 200 L256 184" className="stroke-navy-300" strokeWidth="1.2" />
        {/* brass clasp and label plate */}
        <rect x="166" y="212" width="26" height="16" rx="3" transform="rotate(-5 179 220)" className="fill-brass" />
        <rect x="128" y="242" width="86" height="22" rx="3" transform="rotate(-5 171 253)" className="fill-paper-raised" opacity="0.92" />
        <path d="M138 255 L196 249" transform="rotate(0)" className="stroke-navy-600" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* A market basket with produce, front left. */
function BasketArt({ uid }: LayerProps) {
  const weave = [0, 1, 2, 3, 4, 5, 6];
  return (
    <g>
      <defs>
        <filter id={`${uid}-soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <clipPath id={`${uid}-bowl`}>
          <path d="M40 300 L168 300 L152 352 L56 352 Z" />
        </clipPath>
      </defs>
      <ellipse cx="104" cy="356" rx="66" ry="9" className="fill-navy-800" opacity="0.18" filter={`url(#${uid}-soft)`} />
      <g className="drift" style={{ animationDelay: "-4s" }}>
        <path d="M54 300 C 60 248, 148 248, 154 300" fill="none" className="stroke-brass-ink" strokeWidth="4" strokeLinecap="round" />
        {/* produce */}
        <circle cx="78" cy="296" r="15" className="fill-brass" />
        <circle cx="106" cy="290" r="17" className="fill-navy-500" />
        <circle cx="134" cy="297" r="14" className="fill-brass-ink" />
        <path d="M104 274 q4 -8 12 -6" fill="none" className="stroke-navy-700" strokeWidth="2" strokeLinecap="round" />
        <circle cx="72" cy="290" r="4" fill="#fff" opacity="0.35" />
        {/* the woven bowl */}
        <path d="M40 300 L168 300 L152 352 L56 352 Z" className="fill-brass-wash" />
        <g clipPath={`url(#${uid}-bowl)`} className="stroke-brass" strokeWidth="1.6" opacity="0.8">
          {weave.map((i) => (
            <line key={`h${i}`} x1="30" x2="180" y1={306 + i * 8} y2={306 + i * 8} />
          ))}
          {weave.map((i) => (
            <line key={`v${i}`} x1={50 + i * 18} x2={58 + i * 15} y1="300" y2="352" />
          ))}
        </g>
        <rect x="36" y="296" width="136" height="8" rx="3" className="fill-brass" />
      </g>
    </g>
  );
}

/* The staff card: a float bar and a stamp. The nearest layer. */
function CardArt({ uid }: LayerProps) {
  const cx = 300, cy = 290;
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d9bd7c" />
          <stop offset="45%" stopColor="#b08a3e" />
          <stop offset="100%" stopColor="#7d5f25" />
        </linearGradient>
        <linearGradient id={`${uid}-glow`} x1="0" x2="1">
          <stop offset="0%" stopColor="#5ad1e6" />
          <stop offset="100%" className="[stop-color:var(--color-navy-600)]" />
        </linearGradient>
        <filter id={`${uid}-soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      <ellipse cx={cx} cy={cy + 66} rx="72" ry="10" className="fill-navy-800" opacity="0.2" filter={`url(#${uid}-soft)`} />
      <g className="drift" style={{ animationDelay: "-1s" }}>
        <g transform={`rotate(-7 ${cx} ${cy})`}>
          <rect x={cx - 76} y={cy - 46} width="152" height="96" rx="9" fill="#fbfaf7" className="stroke-hairline-strong" strokeWidth="1" />
          <rect x={cx - 62} y={cy - 32} width="46" height="7" rx="2" className="fill-navy-600" />
          <rect x={cx - 62} y={cy - 18} width="70" height="3" rx="1.5" className="fill-hairline-strong" />
          {/* the float bar: what is left today */}
          <rect x={cx - 62} y={cy + 18} width="124" height="7" rx="3.5" className="fill-paper-deep" />
          <rect x={cx - 62} y={cy + 18} width="78" height="7" rx="3.5" fill={`url(#${uid}-glow)`} />
          <rect x={cx - 62} y={cy + 32} width="34" height="3" rx="1.5" className="fill-hairline-strong" />
        </g>
        {/* the stamp, overlapping the card corner */}
        <g transform={`translate(${cx + 52} ${cy - 44}) rotate(14)`}>
          <circle r="27" fill={`url(#${uid}-metal)`} />
          <circle r="21" className="fill-navy-700" />
          <circle r="21" fill="none" stroke="#f3e6c4" strokeOpacity="0.6" strokeWidth="1" />
          <path d="M-9 1 L-2 8 L10 -7" fill="none" stroke="#f6f5f1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </g>
  );
}

export default HeroStage;
