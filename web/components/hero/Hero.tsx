"use client";

// The landing hero: the promise on the left, the market island on the right,
// and the card's own record of the morning written underneath as it happens.
//
// The 3D scene loads after first paint (three.js is split into its own
// chunk). Without WebGL the stage shows a drawn island instead. Under reduced
// motion the scene draws one still frame: the moment the card is refused.

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { SceneEvent, SceneHandle, TagKey } from "./gno-scene";
import { useMode } from "@/lib/mode";
import { LIVE, PUBLISHED, isDeployed } from "@/lib/config";

const FLOAT = 5;
const SUPPLIERS = ["Mama Bisi · peppers", "Alhaji Musa · butcher", "Gas refill · Yaba"];
const TIMES = ["06:12", "06:31", "06:47", "07:05"];

type Row = { id: number; time: string; who: string; amount: number; ok: boolean };

function Tag({ tone = "navy", children, refCb }: { tone?: "navy" | "refused" | "brass"; children: React.ReactNode; refCb: (el: HTMLSpanElement | null) => void }) {
  const look =
    tone === "refused"
      ? "border-refused/50 text-refused"
      : tone === "brass"
        ? "border-brass/60 text-brass-ink"
        : "border-hairline-strong text-ink";
  return (
    <span ref={refCb} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0 }}>
      <span className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-paper-raised/90 px-2.5 py-1 font-mono text-[0.62rem] font-medium uppercase tracking-[0.12em] shadow-[0_6px_18px_-10px_rgb(18_26_46/0.6)] backdrop-blur ${look}`}>
        <span aria-hidden className={`size-1.5 rounded-full ${tone === "refused" ? "bg-refused" : tone === "brass" ? "bg-brass" : "bg-paid"}`} />
        {children}
      </span>
      <span aria-hidden className="mx-auto block h-3 w-px bg-current opacity-40" />
    </span>
  );
}

function Scribble() {
  return (
    <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden>
      <path d="M4 13 C 60 4, 120 18, 178 9 S 268 6, 296 12" fill="none" stroke="var(--color-brass)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function IslandFallback() {
  // a drawn island for devices without WebGL
  return (
    <svg viewBox="0 0 600 460" className="absolute inset-0 h-full w-full" role="img" aria-label="A market island with the owner's cash tin in the square">
      <defs>
        <linearGradient id="fb-rock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b6d50" />
          <stop offset="1" stopColor="#5f4732" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <path d="M120 230 L300 140 L480 230 L300 320 Z" fill="#86ad62" />
      <path d="M120 230 L300 320 L300 345 L120 255 Z" fill="#7c5b3f" />
      <path d="M480 230 L300 320 L300 345 L480 255 Z" fill="#6b4e36" />
      <path d="M120 255 L300 345 L480 255 L300 450 Z" fill="url(#fb-rock)" />
      <path d="M250 232 L300 207 L350 232 L300 257 Z" fill="#f1e7d1" />
      <rect x="276" y="200" width="48" height="30" rx="4" fill="#2c4a7c" />
      <rect x="276" y="212" width="48" height="4" fill="#c99a36" />
      <ellipse cx="300" cy="238" rx="70" ry="34" fill="none" stroke="#c99a36" strokeWidth="4" />
    </svg>
  );
}

export function Hero() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<Partial<Record<TagKey, HTMLSpanElement | null>>>({});
  const handle = useRef<SceneHandle | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mode] = useMode();
  const [left, setLeft] = useState(FLOAT);
  const [rows, setRows] = useState<Row[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    let dead = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onEvent = (e: SceneEvent) => {
      if (e.kind === "reset") {
        setRows([]);
        setLeft(FLOAT);
        return;
      }
      setLeft(e.left);
      setRows((r) => {
        const n = r.length;
        const row: Row = {
          id: ++seq.current,
          time: TIMES[n % TIMES.length],
          who: e.kind === "pay" ? SUPPLIERS[e.stall] : "Cloth stall · not listed",
          amount: e.amount,
          ok: e.kind === "pay",
        };
        return [...r, row].slice(-4);
      });
    };
    import("./gno-scene")
      .then(({ createGnoScene }) => {
        if (dead || !canvas.current) return;
        try {
          handle.current = createGnoScene({
            canvas: canvas.current,
            mode: document.documentElement.getAttribute("data-mode") === "night" ? "night" : "day",
            still,
            tags: tags.current,
            onEvent,
            onFirstFrame: () => !dead && setReady(true),
          });
        } catch {
          setFailed(true);
          setReady(true);
        }
      })
      .catch(() => {
        setFailed(true);
        setReady(true);
      });
    return () => {
      dead = true;
      handle.current?.dispose();
      handle.current = null;
    };
  }, []);

  useEffect(() => {
    handle.current?.setMode(mode);
  }, [mode]);

  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    handle.current?.setPointer({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 });
  };

  const used = FLOAT - left;
  const pct = Math.max(0, Math.min(1, left / FLOAT));
  const facts = [
    ["Daily float", "set by the owner, held by the chain"],
    ["Who gets paid", "only suppliers on the owner's list"],
    ["Every payment", "says what it was for, in public"],
  ];

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-24 sm:pt-28 lg:pt-28">
      <div className="mx-auto grid w-full max-w-[88rem] items-center gap-x-10 px-5 sm:px-8 lg:grid-cols-12">
        {/* the promise */}
        <div className="relative z-10 lg:col-span-6 xl:col-span-5 xl:pr-4">
          <p className="rise-in inline-flex items-center gap-2.5 rounded-full border border-hairline bg-paper-raised/70 py-1.5 pl-2 pr-3.5 backdrop-blur">
            <span className="flex items-center gap-1.5 rounded-full bg-navy-600 px-2 py-1 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-paper">
              <span aria-hidden className="live-dot size-1.5 rounded-full bg-brass" />
              {isDeployed() ? (LIVE.mainnet ? "Live on mainnet" : PUBLISHED.mainnet ? "On mainnet and Onyx" : "Live on Onyx") : "Onyx testnet"}
            </span>
            <span className="kicker text-[0.66rem]">Petty cash on Gno.land</span>
          </p>

          <h1
            id="hero-title"
            data-hero-headline
            className="rise-in mt-6 font-display text-[clamp(2.6rem,0.9rem+4.4vw,5.6rem)] leading-[0.95] tracking-[-0.03em] text-ink [&_em]:font-normal [&_em]:italic [&_em]:text-navy-600"
            style={{ ["--d" as string]: "0.08s" }}
          >
            Petty cash your staff can spend, <em>but</em>{" "}
            <em className="scribble">
              never
              <Scribble />
            </em>{" "}
            <em>overspend.</em>
          </h1>

          <p className="rise-in mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl" style={{ ["--d" as string]: "0.16s" }}>
            Give each person a card with a daily float. They pay your listed suppliers from their phone. The coins stay in your wallet until
            they do, and the chain itself refuses the rest.
          </p>

          <div className="rise-in mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: "0.24s" }}>
            <Link
              href="/book"
              className="group inline-flex min-h-12 items-center gap-2.5 rounded-[var(--radius-control)] bg-ink px-5 text-[0.95rem] font-medium text-paper shadow-[0_1px_0_rgb(255_255_255/0.16)_inset,0_14px_30px_-14px_rgb(18_26_46/0.8)] transition-[transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-navy-700 night:bg-brass night:text-night night:hover:bg-brass-ink"
            >
              Open your book
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
            </Link>
            <Link
              href="/break"
              className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] border border-hairline-strong bg-paper-raised/60 px-5 text-[0.95rem] font-medium text-ink backdrop-blur transition-colors hover:border-ink"
            >
              Try to break a card
            </Link>
          </div>

          <dl className="rise-in mt-10 grid max-w-xl grid-cols-1 border-t-2 border-ink xs:grid-cols-3" style={{ ["--d" as string]: "0.32s" }}>
            {facts.map(([k, v]) => (
              <div key={k} className="ledger-line py-3.5 pr-4 xs:border-r xs:border-hairline xs:bg-none xs:pl-0 xs:last:border-r-0 xs:[&:not(:first-child)]:pl-4">
                <dt className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-brass-ink">{k}</dt>
                <dd className="m-0 mt-1.5 text-sm leading-snug text-ink-soft">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* the island */}
        <div className="relative mt-12 lg:col-span-6 lg:mt-0 xl:col-span-7">
          <div
            ref={stage}
            data-hero-stage
            data-ready={ready ? "true" : "false"}
            onPointerMove={onMove}
            onPointerLeave={() => handle.current?.setPointer(null)}
            className="scene-in relative h-[340px] w-full xs:h-[380px] sm:h-[480px] lg:h-[600px] xl:h-[660px]"
            style={{ ["--d" as string]: "0.1s" }}
          >
            <div aria-hidden className="pointer-events-none absolute inset-x-[8%] bottom-[6%] h-[18%] rounded-[50%] bg-navy-900/20 blur-2xl night:bg-black/50" />
            {failed ? (
              <IslandFallback />
            ) : (
              <canvas
                ref={canvas}
                data-hero-layer
                role="img"
                aria-label="A market island on Gno.land: a card flies from the owner's cash tin to the listed stalls and pays; at the stall that is not on the list a fence of light turns it back."
                className="absolute inset-0 h-full w-full"
                style={{
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, #000 22%, #000 88%, transparent 100%), linear-gradient(to right, transparent 0%, #000 6%, #000 80%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, #000 22%, #000 88%, transparent 100%), linear-gradient(to right, transparent 0%, #000 6%, #000 80%, transparent 100%)",
                  maskComposite: "intersect",
                  WebkitMaskComposite: "source-in",
                }}
              />
            )}
            {!failed && (
              <div data-hero-layer aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
                <Tag tone="brass" refCb={(el) => (tags.current.book = el)}>
                  The book · 5 GNOT a day
                </Tag>
                <Tag refCb={(el) => (tags.current.s0 = el)}>Listed</Tag>
                <Tag refCb={(el) => (tags.current.s1 = el)}>Listed</Tag>
                <Tag refCb={(el) => (tags.current.s2 = el)}>Listed</Tag>
                <Tag tone="refused" refCb={(el) => (tags.current.x = el)}>
                  Not on the list
                </Tag>
              </div>
            )}
          </div>

          {/* the card's record, written as the scene plays */}
          <aside
            aria-label="Tunde's card this morning"
            className="rise-in relative z-10 mx-auto -mt-6 w-full max-w-md rounded-[var(--radius-sheet)] border border-hairline bg-paper-raised/92 shadow-[var(--shadow-lift)] backdrop-blur-xl lg:absolute lg:bottom-4 lg:left-0 lg:mx-0 lg:mt-0 lg:w-[22rem] xl:-left-6"
            style={{ ["--d" as string]: "0.4s" }}
          >
            <header className="flex items-center justify-between border-b-2 border-ink px-4 py-3">
              <div>
                <p className="font-mono text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-ink-faint">Card 0284…a4b0</p>
                <p className="mt-0.5 font-display text-lg leading-none text-ink">Tunde, market runs</p>
              </div>
              <span className="stamp stamp-paid">Active</span>
            </header>
            <div className="px-4 pt-3.5">
              <div className="flex items-end justify-between gap-3">
                <p className="font-display text-[2.6rem] leading-none tabular-nums tracking-[-0.02em] text-ink">
                  {left.toFixed(2)}
                  <span className="ml-1.5 font-mono text-[0.68rem] font-medium uppercase tracking-[0.14em] text-ink-faint">GNOT left</span>
                </p>
                <p className="pb-1 text-right font-mono text-[0.66rem] leading-tight text-ink-faint">
                  {used.toFixed(2)} spent
                  <br />
                  of {FLOAT.toFixed(2)} today
                </p>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-deep" aria-hidden>
                <div className="h-full rounded-full bg-linear-to-r from-brass to-navy-500 transition-[width] duration-700 ease-out" style={{ width: `${pct * 100}%` }} />
              </div>
            </div>
            <ol className="m-0 mt-2 min-h-[9.5rem] list-none px-4 pb-3 pt-1">
              <AnimatePresence initial={false}>
                {rows.map((r) => (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="ledger-line flex items-center gap-3 py-2 text-[0.8rem]"
                  >
                    <span className="w-10 shrink-0 font-mono text-[0.68rem] text-ink-faint">{r.time}</span>
                    <span className={`min-w-0 flex-1 truncate ${r.ok ? "text-ink" : "text-ink-soft line-through decoration-refused/60"}`}>{r.who}</span>
                    {r.ok ? (
                      <span className="font-mono text-[0.74rem] tabular-nums text-ink">{r.amount.toFixed(2)}</span>
                    ) : (
                      <span className="stamp stamp-refused !px-1.5 !text-[0.56rem]">Refused</span>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
              {rows.length === 0 && <li className="py-2 font-mono text-[0.7rem] text-ink-faint">Opening the market…</li>}
            </ol>
          </aside>
        </div>
      </div>

      {/* a slow strip of plain facts */}
      <div className="relative mt-16 overflow-hidden border-y border-hairline bg-paper-raised/50 py-3.5 lg:mt-14" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-mono text-[0.7rem] font-medium uppercase tracking-[0.16em] text-ink-soft">
          {[0, 1].map((k) => (
            <span key={k} className="flex gap-10">
              {[
                "The owner keeps the coins until a payment",
                "The daily float is checked by Gno.land",
                "Listed suppliers only",
                "Every payment says what it was for",
                "Receipt fingerprints on chain",
                "Cards end on a date the owner picks",
                "Refusals are public too",
              ].map((t) => (
                <span key={t} className="flex items-center gap-10">
                  {t}
                  <span aria-hidden className="inline-block size-1.5 rounded-full bg-brass" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
