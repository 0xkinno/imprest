import Link from "next/link";
import { gnowebURL } from "@/lib/config";

const COLS: { title: string; links: [string, string, boolean?][] }[] = [
  {
    title: "Use it",
    links: [
      ["Open your book", "/book"],
      ["Try to break a card", "/break"],
      ["The two-minute tour", "/explore"],
      ["Put the book on chain", "/deploy"],
    ],
  },
  {
    title: "Read it",
    links: [
      ["Source on GitHub", "https://github.com/0xkinno/imprest", true],
      ["Realm on gnoland-1", gnowebURL("mainnet"), true],
      ["Realm on Onyx", gnowebURL("onyx"), true],
      ["Gno.land", "https://gno.land", true],
      ["Adena wallet", "https://adena.app", true],
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-night text-moon">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_26rem_at_85%_0%,rgb(120_150_210/0.16),transparent_60%),radial-gradient(40rem_24rem_at_0%_100%,rgb(217_169_74/0.12),transparent_60%)]" />
      <div className="relative mx-auto w-full max-w-6xl px-5 pt-16 sm:px-8">
        <div className="grid gap-10 border-t-2 border-moon/80 pt-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-3xl leading-tight">
              Petty cash, <em className="text-brass">counted by the chain.</em>
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-moon-soft">
              Imprest is an open source cash book on Gno.land. The rules live in one public realm you can read line by line.
            </p>
          </div>
          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="md:col-span-3">
              <p className="font-mono text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-brass">{c.title}</p>
              <ul className="mt-4 space-y-2.5">
                {c.links.map(([label, href, ext]) => (
                  <li key={href}>
                    {ext ? (
                      <a href={href} target="_blank" rel="noreferrer" className="text-sm text-moon-soft transition-colors hover:text-moon">
                        {label} <span aria-hidden>↗</span>
                      </a>
                    ) : (
                      <Link href={href} className="text-sm text-moon-soft transition-colors hover:text-moon">
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-night-line py-5 font-mono text-[0.66rem] uppercase tracking-[0.14em] text-moon-soft">
          <span>MIT licence · 0xkinno</span>
          <span>Built for the Gnome Tavern</span>
        </div>
      </div>
      <p aria-hidden className="ghost-mark relative -mb-[0.12em] text-center">
        Imprest
      </p>
    </footer>
  );
}
