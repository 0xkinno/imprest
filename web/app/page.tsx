import Link from "next/link";
import { Hero } from "@/components/hero/Hero";
import { Section } from "@/components/Section";
import { LiveTotals } from "@/components/landing/LiveTotals";

/* ------------------------------------------------------------------ */
/* content                                                              */
/* ------------------------------------------------------------------ */

const COMPARE: [string, string, string][] = [
  ["How much can leave", "Whatever is in the envelope", "Today's float, then nothing until tomorrow"],
  ["Who can be paid", "Anyone Tunde meets", "Only suppliers on Ngozi's list, each under its ceiling"],
  ["What it was for", "Remembered at night, if at all", "Written with every payment"],
  ["Receipts", "Crumpled, sometimes lost", "Fingerprint kept on chain with the payment"],
  ["The count", "The last hour of her day", "Already added up, per card and per supplier"],
];

const STEPS = [
  {
    n: "1",
    who: "Ngozi",
    title: "List who gets paid",
    body: "Her pepper seller, the butcher, the gas refill. Each one gets a ceiling for a single payment.",
    icon: "M5 6h14M5 12h14M5 18h9",
  },
  {
    n: "2",
    who: "Ngozi",
    title: "Issue a card",
    body: "One signature in Adena. The card spends 5 GNOT a day, ends on a date she picks, and touches nothing but this book.",
    icon: "M3.5 7.5h17v10h-17zM3.5 11h17M7 14.5h4",
  },
  {
    n: "3",
    who: "Tunde",
    title: "Pay from the phone",
    body: "He opens his card link. No wallet, no coins of his own. Supplier, amount, what it was for, a photo of the receipt.",
    icon: "M8 3.5h8v17H8zM11 17.5h2",
  },
  {
    n: "4",
    who: "Ngozi",
    title: "Read the evening sheet",
    body: "Every payment with its purpose and receipt fingerprint, per card and per supplier, already added up.",
    icon: "M6 3.5h9l3 3v14H6zM9 11h6M9 14.5h6M9 18h3",
  },
];

const SHEET: { t: string; card: string; who: string; why: string; amt: number; note?: string }[] = [
  { t: "06:12", card: "Tunde", who: "Mama Bisi · peppers", why: "Peppers and tomatoes, 2 baskets", amt: 0.8 },
  { t: "06:31", card: "Tunde", who: "Alhaji Musa · butcher", why: "Goat meat, 3 kg", amt: 1.2 },
  { t: "06:47", card: "Tunde", who: "Cloth stall", why: "Apron", amt: 2.0, note: "Not on the list" },
  { t: "07:05", card: "Tunde", who: "Gas refill · Yaba", why: "12.5 kg refill", amt: 1.5 },
  { t: "09:40", card: "Kemi", who: "Mama Bisi · peppers", why: "Onions", amt: 0.4 },
  { t: "11:15", card: "Kemi", who: "Alhaji Musa · butcher", why: "Chicken, 2 birds", amt: 2.6, note: "Over the ceiling" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const LOCKS = [
  {
    k: "Lock one · Gno.land itself",
    title: "The card's own limits",
    rows: [
      ["Daily float", "Spends at most 5 GNOT a day, gas included, then waits for tomorrow."],
      ["End date", "Stops working on the day the owner picked."],
      ["One door", "Can call this book and nothing else. It cannot send coins, add code or change keys."],
    ],
    foot: "Checked by the chain before the book runs",
  },
  {
    k: "Lock two · the Imprest book",
    title: "The owner's rules",
    rows: [
      ["The list", "Pays only suppliers on the owner's list, each under its ceiling."],
      ["The purpose", "Every payment says what it was for and carries the receipt's fingerprint."],
      ["The rest", "Anything else becomes a request the owner approves or declines."],
    ],
    foot: "Checked by the realm, in public code",
  },
];

const TRY = [
  { href: "/break", k: "No wallet needed", t: "Try to break a card", d: "Seven ways to overspend a live card. Watch each one get refused, with the reason.", hot: true },
  { href: "/explore", k: "Two minutes", t: "Take the tour", d: "Read the book's rules straight from the realm, as anyone on Gno.land can." },
  { href: "/book", k: "Adena, mainnet or Onyx", t: "Open your own book", d: "List a supplier, issue a card, and pay from a phone." },
];

/* ------------------------------------------------------------------ */
/* page                                                                 */
/* ------------------------------------------------------------------ */

export default function Home() {
  const paid = SHEET.filter((r) => !r.note);
  const total = paid.reduce((s, r) => s + r.amt, 0);
  const bySupplier = Object.entries(
    paid.reduce<Record<string, number>>((m, r) => ((m[r.who] = (m[r.who] ?? 0) + r.amt), m), {}),
  ).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...bySupplier.map(([, v]) => v));

  return (
    <main id="content">
      <Hero />

      {/* 02 · the morning */}
      <Section
        id="market"
        pageNo="02"
        kicker="Six in the morning"
        title={
          <>
            The market opens before <em>the owner wakes up.</em>
          </>
        }
        split
      >
        <div className="grid gap-6 text-lg leading-relaxed text-ink-soft sm:grid-cols-2">
          <p>
            Ngozi runs a catering kitchen. At six every morning Tunde is at the market with an envelope of cash and a list in his head. Peppers
            went up again, the butcher wants paying now, the gas man is out of change.
          </p>
          <p>
            At night the envelope comes back lighter and the receipts come back crumpled. Nobody is lying, but nobody can prove it either, and
            the count takes the last hour of her day.
          </p>
        </div>

        <figure className="mt-10 overflow-hidden rounded-[var(--radius-sheet)] border border-hairline bg-paper-raised shadow-[var(--shadow-sheet)]">
          <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.15fr)] border-b-2 border-ink text-left">
            <span className="px-3 py-3 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-ink-faint sm:px-5">The question</span>
            <span className="px-3 py-3 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-ink-faint sm:px-5">An envelope</span>
            <span className="bg-navy-50 px-3 py-3 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-navy-600 sm:px-5">An Imprest card</span>
          </div>
          {COMPARE.map(([q, a, b]) => (
            <div key={q} className="ledger-line grid grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.15fr)] text-[0.86rem] leading-snug sm:text-base">
              <span className="px-3 py-3.5 font-medium text-ink sm:px-5">{q}</span>
              <span className="px-3 py-3.5 text-ink-faint line-through decoration-hairline-strong sm:px-5">{a}</span>
              <span className="bg-navy-50/60 px-3 py-3.5 text-ink sm:px-5">{b}</span>
            </div>
          ))}
          <figcaption className="px-3 py-4 font-display text-xl italic text-ink sm:px-5">
            Tunde carries a card instead of the envelope. It can spend 5 GNOT today. Not a coin more.
          </figcaption>
        </figure>
      </Section>

      {/* 03 · how a card works */}
      <Section
        id="how"
        pageNo="03"
        kicker="How a card works"
        title={
          <>
            Four moves, <em>one signature from the owner.</em>
          </>
        }
        tone="raised"
      >
        <ol className="relative grid list-none gap-px overflow-hidden rounded-[var(--radius-sheet)] border border-hairline bg-hairline p-0 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.n}
              className={`group relative flex flex-col p-6 transition-colors duration-300 ${i === 2 ? "bg-brass-wash/70" : "bg-paper-raised hover:bg-paper"}`}
            >
              <div className="flex items-start justify-between">
                <span className="font-display text-[4.4rem] italic leading-[0.8] text-brass">{s.n}</span>
                <span className="inline-grid size-10 place-items-center rounded-full border border-hairline bg-paper text-navy-600 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105">
                  <Icon d={s.icon} />
                </span>
              </div>
              <p className="mt-7 font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-ink-faint">{s.who}</p>
              <h3 className="mt-1.5 font-display text-[1.75rem] leading-[1.05] text-ink">{s.title}</h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* 04 · the two locks */}
      <Section
        id="locks"
        pageNo="04"
        kicker="The two locks"
        title={
          <>
            The chain checks the float. <em>The book checks the rest.</em>
          </>
        }
        lede={<p>A payment has to pass both. If it fails either one, nothing moves, and the refusal is on chain too.</p>}
        tone="night"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-x-40 -inset-y-20 bg-[radial-gradient(46rem_26rem_at_90%_10%,rgb(120_150_210/0.18),transparent_60%),radial-gradient(36rem_22rem_at_5%_90%,rgb(217_169_74/0.14),transparent_60%)]"
        />

        <ol className="relative mb-10 grid list-none grid-cols-1 gap-2 p-0 font-mono text-[0.64rem] font-medium uppercase tracking-[0.14em] xs:grid-cols-2 lg:grid-cols-4">
          {["Tunde taps Pay", "Lock one: Gno.land", "Lock two: the book", "Supplier is paid"].map((t, i) => (
            <li
              key={t}
              className={`flex items-center gap-2.5 rounded-full border px-3 py-2.5 ${i === 3 ? "border-[#8fe0b6]/50 text-[#8fe0b6]" : "border-night-line text-moon-soft"}`}
            >
              <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.6rem] ${i === 3 ? "bg-[#8fe0b6] text-night" : "bg-night-raised text-brass"}`}>
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ol>

        <div className="relative grid gap-5 lg:grid-cols-2">
          {LOCKS.map((lock, i) => (
            <article key={lock.k} className="relative overflow-hidden rounded-[var(--radius-sheet)] border border-night-line bg-night-raised/80 p-6 backdrop-blur sm:p-8">
              <div aria-hidden className={`absolute -right-10 -top-10 size-40 rounded-full blur-3xl ${i === 0 ? "bg-[rgb(120_150_210/0.25)]" : "bg-[rgb(217_169_74/0.22)]"}`} />
              <div className="relative flex items-center justify-between gap-4">
                <p className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-brass">{lock.k}</p>
                <svg viewBox="0 0 24 24" className="size-7 shrink-0 text-moon" aria-hidden>
                  <rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="12" cy="15.5" r="1.4" fill="var(--color-brass)" />
                </svg>
              </div>
              <h3 className="relative mt-4 font-display text-[2.1rem] leading-tight text-moon">{lock.title}</h3>
              <dl className="relative mt-6 border-t border-night-line">
                {lock.rows.map(([a, b]) => (
                  <div key={a} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b border-night-line py-3.5 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
                    <dt className="font-display text-lg italic text-moon">{a}</dt>
                    <dd className="m-0 text-[0.95rem] leading-relaxed text-moon-soft">{b}</dd>
                  </div>
                ))}
              </dl>
              <p className="relative mt-5 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-moon-soft">{lock.foot}</p>
            </article>
          ))}
        </div>
      </Section>

      {/* 05 · the evening sheet */}
      <Section
        id="sheet"
        pageNo="05"
        kicker="The evening sheet"
        title={
          <>
            The count is done <em>before she gets home.</em>
          </>
        }
        lede={<p>Every payment arrives with its purpose, its supplier and its receipt fingerprint. The refusals are kept too, with the reason.</p>}
      >
        <div className="grid gap-5 lg:grid-cols-12">
          <figure className="m-0 min-w-0 overflow-hidden rounded-[var(--radius-sheet)] border border-hairline bg-paper-raised shadow-[var(--shadow-sheet)] lg:col-span-8">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink px-4 py-3 sm:px-5">
              <p className="font-display text-xl text-ink">
                Ngozi&apos;s Kitchen <span className="italic text-ink-faint">· a market day</span>
              </p>
              <span className="stamp stamp-brass">Example sheet</span>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] border-collapse text-left text-[0.88rem]">
                <thead>
                  <tr className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-ink-faint">
                    <th className="px-4 py-2.5 font-semibold sm:px-5">Time</th>
                    <th className="px-2 py-2.5 font-semibold">Card</th>
                    <th className="px-2 py-2.5 font-semibold">Supplier · for</th>
                    <th className="px-4 py-2.5 text-right font-semibold sm:px-5">GNOT</th>
                  </tr>
                </thead>
                <tbody>
                  {SHEET.map((r) => (
                    <tr key={r.t} className="ledger-line align-top">
                      <td className="px-4 py-3 font-mono text-[0.75rem] text-ink-faint sm:px-5">{r.t}</td>
                      <td className="px-2 py-3 text-ink">{r.card}</td>
                      <td className="px-2 py-3">
                        <span className={r.note ? "text-ink-soft" : "text-ink"}>{r.who}</span>
                        <span className="block text-[0.8rem] text-ink-faint">{r.why}</span>
                      </td>
                      <td className="px-4 py-3 text-right sm:px-5">
                        {r.note ? (
                          <span className="stamp stamp-refused">{r.note}</span>
                        ) : (
                          <span className="font-mono tabular-nums text-ink">{r.amt.toFixed(2)}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-ink">
                    <td colSpan={3} className="px-4 py-3 font-display text-lg italic text-ink sm:px-5">
                      Paid today, {paid.length} payments
                    </td>
                    <td className="px-4 py-3 text-right font-display text-2xl tabular-nums text-ink sm:px-5">{total.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </figure>

          <aside className="flex min-w-0 flex-col gap-5 lg:col-span-4">
            <div className="rounded-[var(--radius-sheet)] border border-hairline bg-paper-raised p-5 shadow-[var(--shadow-sheet)]">
              <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-ink-faint">Per supplier</p>
              <ul className="mt-4 space-y-3.5">
                {bySupplier.map(([who, v]) => (
                  <li key={who}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="truncate text-ink">{who.split(" · ")[0]}</span>
                      <span className="font-mono tabular-nums text-ink-soft">{v.toFixed(2)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-paper-deep">
                      <div className="h-full rounded-full bg-linear-to-r from-navy-400 to-navy-700" style={{ width: `${(v / max) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative overflow-hidden rounded-[var(--radius-sheet)] border border-brass/40 bg-brass-wash/60 p-5">
              <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-brass-ink">Refused, and kept</p>
              <p className="mt-3 font-display text-[2.8rem] leading-none text-ink">
                2 <span className="text-xl italic text-ink-soft">tries stopped</span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                One supplier not on the list, one payment over the supplier&apos;s ceiling. No coin moved, and each refusal is written with its reason.
              </p>
            </div>
          </aside>
        </div>
      </Section>

      {/* 06 · live numbers */}
      <Section id="numbers" pageNo="06" kicker="Live numbers" title={<>Read from the chain, <em>not from us.</em></>} tone="raised">
        <LiveTotals />
      </Section>

      {/* 07 · try it */}
      <Section
        id="try"
        pageNo="07"
        kicker="Try it in two minutes"
        title={
          <>
            Open a book, issue a card, <em>try to overspend it.</em>
          </>
        }
        lede={
          <p>
            You need Adena and a little GNOT, real on gnoland-1 or test GNOT on Onyx. Or skip all of that: the break page hands you a live card with a small float and asks
            you to beat it.
          </p>
        }
      >
        <div className="grid gap-4 md:grid-cols-3">
          {TRY.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className={`group relative flex min-h-[13rem] flex-col justify-between overflow-hidden rounded-[var(--radius-sheet)] border p-6 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] ${
                c.hot ? "border-ink bg-ink text-paper" : "border-hairline bg-paper-raised text-ink hover:border-ink"
              }`}
            >
              <p className={`font-mono text-[0.62rem] font-semibold uppercase tracking-[0.16em] ${c.hot ? "text-brass" : "text-brass-ink"}`}>{c.k}</p>
              <div>
                <p className="font-display text-[2rem] leading-[1.02]">{c.t}</p>
                <p className={`mt-2 text-sm leading-relaxed ${c.hot ? "opacity-80" : "text-ink-soft"}`}>{c.d}</p>
              </div>
              <span aria-hidden className="absolute right-5 top-5 text-xl transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1">
                ↗
              </span>
            </Link>
          ))}
        </div>
      </Section>
    </main>
  );
}
