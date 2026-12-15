"use client";

// CapsuleNav: a floating square capsule (14px corners, not a pill) that sits
// over the page. Brand left, links centred, wallet on the right.
//
// The wallet is a slot, so any stack fits (wagmi / RainbowKit, Solana wallet
// adapter, Privy). Either pass `walletSlot` to render your own control, or
// pass `wallet` and the built-in WalletControl draws:
//   disconnected: a navy "Connect wallet" button
//   connecting:   the same button, busy
//   connected:    a mono address chip and a square power button that
//                 disconnects (aria-label "Disconnect wallet")
//
// Motion: the active link's backing slides between links with a shared
// layoutId; the capsule firms up (more opaque, deeper shadow) after the page
// scrolls. Under reduced motion the slide is instant.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";

export type NavLink = { href: string; label: string };

export type WalletState = {
  status: "disconnected" | "connecting" | "connected";
  address?: string;
  onConnect: () => void;
  onDisconnect: () => void;
};

export type CapsuleNavProps = {
  brand: ReactNode;
  links: NavLink[];
  /** use the built-in wallet control */
  wallet?: WalletState;
  /** or render your own (it replaces the built-in control) */
  walletSlot?: ReactNode;
  /** small controls shown before the wallet on every width (the day/night switch) */
  tools?: ReactNode;
};

/** the capsule's height plus its top gap: pad the first section by this */
export const NAV_OFFSET_PX = 88;

function shortAddress(a: string) {
  return a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
}

function PowerIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      <path d="M12 3.5v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M6.6 6.9a7.5 7.5 0 1 0 10.8 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 animate-spin" aria-hidden focusable="false">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function WalletControl({ wallet, full = false }: { wallet: WalletState; full?: boolean }) {
  if (wallet.status === "connected" && wallet.address) {
    return (
      <div className={`flex items-center gap-1.5 ${full ? "w-full" : ""}`}>
        <span
          className={`inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-hairline bg-paper px-3 font-mono text-[0.8rem] tabular-nums text-ink ${full ? "flex-1" : ""}`}
          title={wallet.address}
        >
          <span aria-hidden className="size-1.5 rounded-full bg-brass shadow-[0_0_0_3px_rgb(var(--glow-warm-rgb)/0.2)]" />
          <span className="sr-only">Connected wallet </span>
          {shortAddress(wallet.address)}
        </span>
        <button
          type="button"
          onClick={wallet.onDisconnect}
          aria-label="Disconnect wallet"
          title="Disconnect wallet"
          className="group inline-grid size-10 shrink-0 place-items-center rounded-[var(--radius-control)] border border-hairline bg-paper text-ink-soft transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-paper"
        >
          <PowerIcon className="size-[18px] transition-transform duration-300 group-hover:rotate-[-18deg]" />
        </button>
      </div>
    );
  }

  const busy = wallet.status === "connecting";
  return (
    <button
      type="button"
      onClick={wallet.onConnect}
      disabled={busy}
      aria-busy={busy}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-navy-600 px-4 text-sm font-medium text-paper shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_8px_20px_-10px_rgb(var(--glow-rgb)/0.9)] transition-[background-color,box-shadow,transform] duration-200 hover:bg-navy-700 hover:shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_10px_28px_-10px_rgb(var(--glow-rgb)/1)] active:translate-y-px disabled:cursor-progress disabled:opacity-80 ${full ? "w-full" : ""}`}
    >
      {busy && <Spinner />}
      {busy ? "Connecting…" : "Connect wallet"}
    </button>
  );
}

export function CapsuleNav({ brand, links, wallet, walletSlot, tools }: CapsuleNavProps) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  // a new route closes the menu
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const wide = window.matchMedia("(min-width: 48rem)");
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const slide = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 34 };
  const walletNode = walletSlot ?? (wallet ? <WalletControl wallet={wallet} /> : null);
  const walletNodeFull = walletSlot ?? (wallet ? <WalletControl wallet={wallet} full /> : null);

  return (
    <header
      data-capsule-nav
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5"
    >
      <div
        data-scrolled={scrolled}
        className="pointer-events-auto relative mx-auto flex h-14 w-full max-w-6xl items-center gap-2 rounded-[var(--radius-capsule)] border border-hairline/80 bg-paper-raised/70 pl-3 pr-2 shadow-[var(--shadow-capsule)] backdrop-blur-xl backdrop-saturate-150 transition-[background-color,box-shadow] duration-300 data-[scrolled=true]:bg-paper-raised/90 data-[scrolled=true]:shadow-[var(--shadow-lift)] sm:pl-4"
      >
        <Link href="/" className="flex min-h-10 shrink-0 items-center gap-2 rounded-[var(--radius-control)] pr-1" aria-label="Home">
          {brand}
        </Link>

        {/* links: in flow on md (room for a connected wallet), optically centred on lg */}
        <nav aria-label="Main" className="hidden md:ml-2 md:block lg:absolute lg:left-1/2 lg:ml-0 lg:-translate-x-1/2">
          <LayoutGroup id="capsule-nav">
            <ul className="flex items-center gap-0.5" onPointerLeave={() => setHovered(null)}>
              {links.map((l) => {
                const active = isActive(l.href);
                return (
                  <li key={l.href} className="relative">
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      onPointerEnter={() => setHovered(l.href)}
                      onFocus={() => setHovered(l.href)}
                      onBlur={() => setHovered(null)}
                      className={`relative z-10 inline-flex h-9 items-center rounded-[var(--radius-control)] px-3.5 text-sm font-medium transition-colors ${
                        active ? "text-ink" : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      {l.label}
                    </Link>
                    {hovered === l.href && !active && (
                      <motion.span
                        layoutId="nav-hover"
                        transition={slide}
                        aria-hidden
                        className="absolute inset-0 rounded-[var(--radius-control)] bg-paper-deep/70"
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        transition={slide}
                        aria-hidden
                        className="absolute inset-0 rounded-[var(--radius-control)] border border-hairline bg-paper shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_4px_12px_-6px_rgb(20_29_49/0.25)]"
                      >
                        <span className="absolute inset-x-3 -bottom-px h-px bg-brass" />
                      </motion.span>
                    )}
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          {tools}
          <div className="hidden sm:block">{walletNode}</div>
          <button
            ref={toggle}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-grid size-10 place-items-center rounded-[var(--radius-control)] border border-hairline bg-paper text-ink md:hidden"
          >
            <span aria-hidden className="relative block h-2.5 w-4">
              <span
                className={`absolute inset-x-0 top-0 h-[1.5px] rounded bg-current transition-transform duration-300 ${open ? "translate-y-[4.5px] rotate-45" : ""}`}
              />
              <span
                className={`absolute inset-x-0 bottom-0 h-[1.5px] rounded bg-current transition-transform duration-300 ${open ? "-translate-y-[4.5px] -rotate-45" : ""}`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* mobile sheet: drops from under the capsule */}
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            key="sheet"
            initial={reduce ? false : { opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto mx-auto mt-2 w-full max-w-6xl origin-top rounded-[var(--radius-capsule)] border border-hairline bg-paper-raised/95 p-2 shadow-[var(--shadow-lift)] backdrop-blur-xl md:hidden"
          >
            <nav aria-label="Main">
              <ul className="divide-y divide-hairline/70">
                {links.map((l, i) => (
                  <li key={l.href}>
                    <Link
                      ref={i === 0 ? firstLink : undefined}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(l.href) ? "page" : undefined}
                      className="flex min-h-12 items-center justify-between rounded-[var(--radius-control)] px-3 font-display text-2xl text-ink aria-[current=page]:text-navy-600"
                    >
                      {l.label}
                      <span aria-hidden className="font-mono text-xs text-ink-faint">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            {walletNodeFull && <div className="mt-2 border-t border-hairline/70 p-1 pt-3 sm:hidden">{walletNodeFull}</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default CapsuleNav;
