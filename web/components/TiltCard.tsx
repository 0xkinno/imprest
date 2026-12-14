"use client";

// TiltCard: a sheet of paper that leans toward the cursor and catches a navy
// glow where the pointer is.
//
// How it works
// - The OUTER element owns perspective and the pointer handlers. It never
//   rotates, so its bounding box is a stable frame for pointer maths.
// - The INNER motion.div rotates (rotateX / rotateY from springs) with
//   preserve-3d, so <TiltLayer depth={n}> children float n px toward you.
// - Two glow layers follow the pointer through one motion template each:
//   a soft spotlight over the face and a brighter rim drawn only on the 1px
//   border (the .tilt-rim mask in globals.css). An outer box-shadow glow
//   switches on with data-glow="on".
//
// Safety
// - Tilt runs only for fine pointers that hover, and never under
//   prefers-reduced-motion. Reduced motion keeps the glow (opacity only).
// - Touch: a press shows the glow under the finger, no tilt.
// - Keyboard: focus inside the card centres the glow, so it reads the same.
// - Transforms only; no layout is read during the move except the outer
//   rect, which is cached on enter and refreshed on scroll or resize.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

const TiltContext = createContext<{ tilting: boolean }>({ tilting: false });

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

export type TiltCardProps = {
  children: ReactNode;
  className?: string;
  /** most rotation in degrees at the card's edge */
  maxTilt?: number;
  /** perspective distance in px: smaller is more dramatic */
  perspective?: number;
  /** spotlight radius in px */
  glowSize?: number;
  /** "navy" (default) or "brass" for the one card that matters most */
  tone?: "navy" | "brass";
  /** the outer element: use "li" inside a list, "article" for standalone cards */
  as?: "div" | "article" | "li";
  style?: CSSProperties;
};

const SPRING = { stiffness: 220, damping: 20, mass: 0.6 };

export function TiltCard({
  children,
  className = "",
  maxTilt = 7,
  perspective = 900,
  glowSize = 380,
  tone = "navy",
  as = "div",
  style,
}: TiltCardProps) {
  const outer = useRef<HTMLDivElement>(null);
  const rect = useRef<DOMRect | null>(null);
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const tilting = fine && !reduce;
  const [glowOn, setGlowOn] = useState(false);

  // pointer, normalised to -0.5 .. 0.5 across the card
  const nx = useMotionValue(0);
  const ny = useMotionValue(0);
  const sx = useSpring(nx, SPRING);
  const sy = useSpring(ny, SPRING);
  const rotateX = useTransform(sy, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-maxTilt, maxTilt]);
  // a whisper of lift toward the viewer while tilting
  const lift = useTransform(sx, (v) => (tilting ? 6 + Math.abs(v) * 6 : 0));

  // glow position in px inside the card, and its strength
  const gx = useMotionValue(-9999);
  const gy = useMotionValue(-9999);
  const glowTarget = useMotionValue(0);
  const glow = useSpring(glowTarget, { stiffness: 180, damping: 26 });

  const rgb = tone === "brass" ? "var(--glow-warm-rgb)" : "var(--glow-rgb)";
  const spotlight = useMotionTemplate`radial-gradient(${glowSize}px circle at ${gx}px ${gy}px, rgb(${rgb} / 0.16), transparent 62%)`;
  const rim = useMotionTemplate`radial-gradient(${Math.round(glowSize * 0.7)}px circle at ${gx}px ${gy}px, rgb(${rgb} / 0.85), rgb(${rgb} / 0.12) 55%, transparent 75%)`;

  const measure = useCallback(() => {
    rect.current = outer.current?.getBoundingClientRect() ?? null;
  }, []);

  useEffect(() => {
    if (!glowOn) return;
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [glowOn, measure]);

  const track = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = rect.current;
    if (!r) return;
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    gx.set(x);
    gy.set(y);
    if (tilting) {
      nx.set(Math.min(0.5, Math.max(-0.5, x / r.width - 0.5)));
      ny.set(Math.min(0.5, Math.max(-0.5, y / r.height - 0.5)));
    }
  };

  const start = (e: ReactPointerEvent<HTMLDivElement>) => {
    measure();
    track(e);
    glowTarget.set(1);
    setGlowOn(true);
  };

  const end = () => {
    nx.set(0);
    ny.set(0);
    glowTarget.set(0);
    setGlowOn(false);
  };

  const onPointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.pointerType === "pen") start(e);
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") start(e);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") end();
  };

  // keyboard: a focused control inside the card lights it from the centre
  const onFocus = () => {
    measure();
    const r = rect.current;
    if (r) {
      gx.set(r.width / 2);
      gy.set(r.height * 0.4);
    }
    glowTarget.set(1);
    setGlowOn(true);
  };
  const onBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) end();
  };

  // the outer element is the semantic one (li, article, div); it never rotates
  const Outer = as as "div";

  return (
    <Outer
      ref={outer}
      className="relative h-full"
      style={{ perspective: `${perspective}px` }}
      onPointerEnter={onPointerEnter}
      onPointerMove={track}
      onPointerLeave={end}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={end}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <motion.div
        data-glow={glowOn ? "on" : "off"}
        className={`tilt-card relative isolate h-full rounded-[var(--radius-sheet)] border border-hairline bg-paper-raised shadow-[var(--shadow-sheet)] ${className}`}
        style={{
          ...style,
          rotateX: tilting ? rotateX : 0,
          rotateY: tilting ? rotateY : 0,
          z: lift,
          transformStyle: "preserve-3d",
          willChange: tilting ? "transform" : undefined,
        }}
      >
        {/* spotlight over the face */}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
          style={{ background: spotlight, opacity: glow }}
        />
        {/* rim glow on the border ring only */}
        <motion.span aria-hidden className="tilt-rim" style={{ background: rim, opacity: glow }} />
        <TiltContext.Provider value={{ tilting }}>{children}</TiltContext.Provider>
      </motion.div>
    </Outer>
  );
}

/** A child that floats toward the viewer while its card tilts. */
export function TiltLayer({
  depth = 24,
  className = "",
  children,
}: {
  depth?: number;
  className?: string;
  children: ReactNode;
}) {
  const { tilting } = useContext(TiltContext);
  return (
    <div
      className={className}
      style={{
        transform: tilting ? `translateZ(${depth}px)` : undefined,
        transformStyle: "preserve-3d",
      }}
    >
      {children}
    </div>
  );
}

export default TiltCard;
