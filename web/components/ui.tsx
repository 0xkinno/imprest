"use client";

// Small shared pieces: the page frame, buttons, notices, provenance captions,
// the float bar and the gnoweb link.

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { NETS, type NetKey } from "@/lib/config";
import { useApp } from "@/lib/app-state";
import { gnot } from "@/lib/format";

export function Page({
  kicker,
  title,
  lede,
  aside,
  children,
  wide = false,
}: {
  kicker: string;
  title: ReactNode;
  lede?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <main id="content" className={`mx-auto w-full ${wide ? "max-w-6xl" : "max-w-5xl"} px-5 pb-24 pt-28 sm:px-8 sm:pt-32`}>
      <header className="rise-in relative">
        <p className="kicker flex items-center gap-3 border-t-2 border-ink pt-4">
          <span aria-hidden className="size-1.5 rounded-full bg-brass" />
          {kicker}
        </p>
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-3xl">
            <h1 className="mt-5 font-display text-[clamp(2.5rem,1.5rem+3.4vw,4.6rem)] leading-[0.98] tracking-[-0.025em] text-ink [&_em]:italic [&_em]:text-navy-600">{title}</h1>
            {lede && <div className="mt-5 text-lg leading-relaxed text-ink-soft">{lede}</div>}
          </div>
          {aside ?? <Seal />}
        </div>
      </header>
      <div className="mt-10">{children}</div>
    </main>
  );
}

/** A brass ledger seal, set beside each page's title on wide screens. */
export function Seal() {
  return (
    <div aria-hidden className="pointer-events-none hidden select-none lg:block">
      <svg viewBox="0 0 200 200" className="size-44 -rotate-12 text-brass-ink opacity-90 xl:size-48">
        <defs>
          <path id="seal-ring" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
          <radialGradient id="seal-fill" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="var(--color-brass-wash)" />
            <stop offset="100%" stopColor="var(--color-paper-deep)" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="96" fill="url(#seal-fill)" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 4" />
        <circle cx="100" cy="100" r="58" fill="none" stroke="currentColor" strokeWidth="1" />
        <text fill="currentColor" style={{ font: "500 11.5px var(--font-plex-mono)", letterSpacing: "0.32em" }}>
          <textPath href="#seal-ring" startOffset="0" textLength="452" lengthAdjust="spacing">
            PETTY CASH · COUNTED ON GNO.LAND · IMPREST ·
          </textPath>
        </text>
        <g transform="translate(100 100)">
          <rect x="-24" y="-12" width="48" height="30" rx="5" fill="var(--color-navy-700)" />
          <rect x="-24" y="-12" width="48" height="8" rx="3" fill="var(--color-brass)" />
          <circle cx="0" cy="6" r="6" fill="var(--color-brass)" />
          <text y="44" textAnchor="middle" fill="currentColor" style={{ font: "italic 500 15px var(--font-fraunces)" }}>
            the book
          </text>
        </g>
      </svg>
    </div>
  );
}

/** Big figures for a page header: the few numbers that matter most. */
export function Figures({ items }: { items: { value: ReactNode; label: string }[] }) {
  return (
    <dl className="grid grid-cols-3 gap-0 border-t-2 border-ink lg:min-w-[26rem]">
      {items.map((it, i) => (
        <div key={it.label} className={`ledger-line px-4 pb-3 pt-4 ${i > 0 ? "border-l border-hairline" : "pl-0"}`}>
          <dt className="kicker text-[0.65rem] text-brass-ink">{it.label}</dt>
          <dd className="m-0 mt-2 font-display text-[2.6rem] leading-none tracking-[-0.03em] text-ink">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Panel({ title, aside, children, className = "" }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[var(--radius-sheet)] border border-hairline bg-paper-raised/90 p-5 shadow-[var(--shadow-sheet)] backdrop-blur sm:p-6 ${className}`}>
      {(title || aside) && (
        <div className="ledger-line -mx-5 mb-5 flex flex-wrap items-baseline justify-between gap-2 px-5 pb-3.5 sm:-mx-6 sm:px-6">
          {title && <h2 className="font-display text-[1.6rem] leading-tight tracking-[-0.01em] text-ink">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] px-4.5 text-[0.9rem] font-medium transition-[background-color,border-color,color,transform] duration-200 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55";

export function Button({ children, tone = "primary", busy = false, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "quiet" | "danger"; busy?: boolean }) {
  const look =
    tone === "primary"
      ? "bg-ink text-paper hover:bg-navy-700 shadow-[0_1px_0_rgb(255_255_255/0.14)_inset,0_10px_24px_-14px_rgb(18_26_46/0.9)] night:hover:bg-navy-600"
      : tone === "danger"
        ? "border border-hairline-strong bg-paper-raised/60 text-ink hover:border-refused hover:text-refused"
        : "border border-hairline-strong bg-paper-raised/60 text-ink hover:border-ink";
  return (
    <button type="button" aria-busy={busy} disabled={busy || rest.disabled} className={`${btnBase} ${look} ${className}`} {...rest}>
      {busy && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {children}
    </button>
  );
}

export function LinkButton({ href, children, tone = "primary", external = false }: { href: string; children: ReactNode; tone?: "primary" | "quiet"; external?: boolean }) {
  const look =
    tone === "primary"
      ? "bg-ink text-paper hover:bg-navy-700 shadow-[0_1px_0_rgb(255_255_255/0.14)_inset,0_10px_24px_-14px_rgb(18_26_46/0.9)] night:hover:bg-navy-600"
      : "border border-hairline-strong bg-paper-raised/60 text-ink hover:border-ink";
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={`${btnBase} ${look}`}>
      {children}
    </a>
  ) : (
    <Link href={href} className={`${btnBase} ${look}`}>
      {children}
    </Link>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-faint">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full min-h-11 rounded-[var(--radius-control)] border border-hairline-strong bg-paper px-3 text-ink placeholder:text-ink-faint/70 transition-[border-color,box-shadow] focus:border-navy-500 focus:shadow-[0_0_0_4px_rgb(var(--glow-rgb)/0.14)] focus:outline-none";

export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "refused"; children: ReactNode }) {
  const look =
    tone === "ok"
      ? "border-navy-300 bg-navy-50 text-ink"
      : tone === "refused"
        ? "border-refused/40 bg-refused-wash text-refused"
        : "border-hairline bg-paper text-ink-soft";
  return (
    <div role={tone === "refused" ? "alert" : "status"} className={`rounded-[var(--radius-control)] border px-4 py-3 text-sm leading-relaxed ${look}`}>
      {children}
    </div>
  );
}

/** A big serif figure with a small mono caption saying where it came from. */
export function Figure({ value, unit, source }: { value: ReactNode; unit?: string; source: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="flex items-baseline gap-2">
        <span className="font-display text-5xl leading-none tabular-nums text-ink">{value}</span>
        {unit && <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-faint">{unit}</span>}
      </p>
      <p className="mt-2 font-mono text-[0.68rem] text-ink-faint">{source}</p>
    </div>
  );
}

export function TxLink({ net, hash, height }: { net: NetKey; hash: string; height?: number }) {
  if (!hash) return null;
  const hex = (() => {
    if (/^(0x)?[0-9a-fA-F]{64}$/.test(hash)) return hash.replace(/^0x/, "").toLowerCase();
    try {
      return [...atob(hash)].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
    } catch {
      return hash;
    }
  })();
  return (
    <span className="font-mono text-xs text-ink-soft">
      tx {hex.slice(0, 10)}…{height ? ` · block ${height.toLocaleString("en-US")}` : ""} · {NETS[net].chainId}
    </span>
  );
}

export function GnowebLink({ href, children = "See it on gnoweb" }: { href: string; children?: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 underline decoration-navy-200 underline-offset-4 hover:decoration-navy-600">
      {children}
      <span aria-hidden>↗</span>
    </a>
  );
}

/** Today's float, drawn in SVG. Glows briefly when it changes. */
export function FloatBar({ limit, used }: { limit: number; used: number }) {
  const left = Math.max(0, limit - used);
  const pct = limit > 0 ? Math.min(1, left / limit) : 0;
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    setPulse(true);
    const t = window.setTimeout(() => setPulse(false), 900);
    return () => window.clearTimeout(t);
  }, [used]);
  return (
    <figure className="m-0">
      <div
        role="img"
        aria-label={`${gnot(left)} of ${gnot(limit)} GNOT left today`}
        className="relative h-2.5 w-full overflow-hidden rounded-full bg-paper-deep shadow-[inset_0_1px_2px_rgb(18_26_46/0.12)]"
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-brass to-navy-500 transition-[width,filter] duration-700"
          style={{ width: `${pct * 100}%`, minWidth: pct > 0 ? 10 : 0, filter: pulse ? "drop-shadow(0 0 6px rgb(var(--glow-warm-rgb) / 0.8))" : "none" }}
        />
      </div>
      <figcaption className="mt-2 flex justify-between font-mono text-[0.7rem] text-ink-faint">
        <span>{gnot(left)} GNOT left today</span>
        <span>of {gnot(limit)}</span>
      </figcaption>
    </figure>
  );
}

export function NetPicker() {
  const { net, setNet } = useApp();
  return (
    <div role="group" aria-label="Network" className="inline-flex rounded-[var(--radius-control)] border border-hairline bg-paper p-0.5 font-mono text-[0.72rem]">
      {(["mainnet", "onyx"] as NetKey[]).map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={net === n}
          onClick={() => setNet(n)}
          className={`min-h-8 rounded-[8px] px-3 ${net === n ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"}`}
        >
          {NETS[n].chainId}
        </button>
      ))}
    </div>
  );
}
