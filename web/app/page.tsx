import { HeroStage } from "@/components/HeroStage";
import { Section } from "@/components/Section";
import { TiltCard, TiltLayer } from "@/components/TiltCard";
import { LinkButton } from "@/components/ui";
import { LiveTotals } from "@/components/landing/LiveTotals";

const STEPS = [
  {
    n: "01",
    who: "Ngozi",
    title: "List who gets paid",
    body: "Her vegetable seller, the butcher, the gas refill. Each one gets a ceiling for a single payment.",
  },
  {
    n: "02",
    who: "Ngozi",
    title: "Issue a card",
    body: "One signature in Adena. The card can spend 5 GNOT a day, ends on a date she picks, and can only touch this book.",
  },
  {
    n: "03",
    who: "Tunde",
    title: "Pay from the phone",
    body: "He opens his card link. No wallet, no coins of his own. Supplier, amount, what it was for, a photo of the receipt.",
  },
  {
    n: "04",
    who: "Ngozi",
    title: "Read the evening sheet",
    body: "Every payment with its purpose and receipt fingerprint, per card and per supplier, already added up.",
  },
];

export default function Home() {
  return (
    <main id="content">
      <HeroStage
        kicker="Petty cash on Gno.land"
        title={
          <>
            Petty cash your staff can spend, <em>but never overspend.</em>
          </>
        }
        lede={
          <p>
            Give each person a card with a daily float. They pay your listed suppliers from their phone. The money stays in your wallet
            until they do.
          </p>
        }
        actions={
          <>
            <LinkButton href="/book">Open your book</LinkButton>
            <LinkButton href="/explore" tone="quiet">
              Take the two-minute tour
            </LinkButton>
          </>
        }
        caption={
          <>
            <span className="text-brass-ink">Fig. 1</span>
            <span>The tin, the spike, the basket and the card</span>
          </>
        }
      />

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
            Ngozi runs a catering kitchen. At six every morning Tunde is at the market with an envelope of cash and a list in his head.
            Peppers went up again, the butcher wants paying now, the gas man is out of change.
          </p>
          <p>
            At night the envelope comes back lighter and the receipts come back crumpled. Nobody is lying, but nobody can prove it either,
            and the count takes the last hour of her day.
          </p>
          <p className="sm:col-span-2 border-l-2 border-brass pl-5 font-display text-[1.7rem] leading-snug text-ink">
            With Imprest, Tunde carries a card instead of the envelope. It can spend 5 GNOT today. Not a coin more.
          </p>
        </div>
      </Section>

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
        <ol className="grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <TiltCard key={s.n} as="li" tone={i === 2 ? "brass" : "navy"} className="p-6">
              <TiltLayer depth={14}>
                <p className="kicker flex justify-between">
                  <span>{s.n}</span>
                  <span className="text-ink-faint">{s.who}</span>
                </p>
              </TiltLayer>
              <TiltLayer depth={28}>
                <h3 className="mt-4 font-display text-[1.75rem] leading-[1.05] text-ink">{s.title}</h3>
              </TiltLayer>
              <p className="mt-3 text-ink-soft">{s.body}</p>
            </TiltCard>
          ))}
        </ol>
      </Section>

      <Section
        id="locks"
        pageNo="04"
        kicker="The two locks"
        title={
          <>
            The chain checks the float. <em>The book checks the rest.</em>
          </>
        }
        lede={<p>A payment has to pass both. If it fails either one, nothing moves and the reason is on chain.</p>}
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <TiltCard as="article" className="p-7">
            <p className="kicker">Lock one · Gno.land itself</p>
            <h3 className="mt-4 font-display text-3xl leading-tight text-ink">The card&apos;s own limits</h3>
            <ul className="mt-5 space-y-3 text-ink-soft">
              <li>Spends at most the daily float, gas included, then waits for tomorrow.</li>
              <li>Stops working on the end date the owner picked.</li>
              <li>Can call this book and nothing else. It cannot send coins, add code or change keys.</li>
            </ul>
            <p className="mt-6 font-mono text-[0.7rem] text-ink-faint">checked by the chain before the book runs</p>
          </TiltCard>
          <TiltCard as="article" tone="brass" className="p-7">
            <p className="kicker">Lock two · the Imprest book</p>
            <h3 className="mt-4 font-display text-3xl leading-tight text-ink">The owner&apos;s rules</h3>
            <ul className="mt-5 space-y-3 text-ink-soft">
              <li>Pays only suppliers on the owner&apos;s list, each under its ceiling.</li>
              <li>Every payment says what it was for and carries the receipt&apos;s fingerprint.</li>
              <li>Anything else becomes a request the owner approves or declines.</li>
            </ul>
            <p className="mt-6 font-mono text-[0.7rem] text-ink-faint">checked by the realm, in public code</p>
          </TiltCard>
        </div>
      </Section>

      <Section id="numbers" pageNo="05" kicker="Live numbers" title={<>Read from the chain, <em>not from us.</em></>} tone="raised">
        <LiveTotals />
      </Section>

      <Section
        id="try"
        pageNo="06"
        kicker="Try it in two minutes"
        title={
          <>
            Open a book, issue a card, <em>try to overspend it.</em>
          </>
        }
        lede={
          <p>
            You need Adena and a little test GNOT on Onyx. Or skip all of that: the break page hands you a live card with a small float
            and asks you to beat it.
          </p>
        }
      >
        <div className="flex flex-wrap gap-3">
          <LinkButton href="/book">Open your book</LinkButton>
          <LinkButton href="/break" tone="quiet">
            Try to break a card
          </LinkButton>
          <LinkButton href="/explore" tone="quiet">
            Read the tour
          </LinkButton>
        </div>
      </Section>
    </main>
  );
}
