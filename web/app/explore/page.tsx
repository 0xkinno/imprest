"use client";

import { NETS, DEPLOYER, gnowebSource, gnowebURL, isDeployed, realmPath } from "@/lib/config";
import { useApp } from "@/lib/app-state";
import { GnowebLink, NetPicker, Notice, Page, Panel } from "@/components/ui";

const SAMPLE_OWNER = process.env.NEXT_PUBLIC_BREAK_OWNER ?? "";

export default function Explore() {
  const { net } = useApp();
  const stops = [
    {
      n: "01",
      title: "The rules, in plain words",
      body: "The realm prints its own rules: who can pay, who can change the book, what a payment must carry.",
      href: gnowebURL(net, "rules"),
      link: "Read the rules page",
    },
    {
      n: "02",
      title: "A real book",
      body: "Suppliers with their limits, cards with what they spent, and every payment with its purpose and receipt fingerprint.",
      href: SAMPLE_OWNER ? gnowebURL(net, `book/${SAMPLE_OWNER}`) : gnowebURL(net),
      link: "Open a live book",
    },
    {
      n: "03",
      title: "Where the card is checked",
      body: "The realm asks runtime.GetSessionInfo() who is signing. The owner's own key can change the book; a card key can only pay or ask.",
      href: gnowebSource(net, "imprest.gno"),
      link: "See imprest.gno",
    },
    {
      n: "04",
      title: "Where the money moves",
      body: "A payment goes straight from the owner's wallet, through the realm, to the supplier, and the realm checks it kept nothing.",
      href: gnowebSource(net, "money.gno"),
      link: "See money.gno",
    },
    {
      n: "05",
      title: "Try to break it",
      body: "A live card with its key published. The chain and the book refuse every overspend in public.",
      href: "/break",
      link: "Go to the break page",
    },
  ];
  return (
    <Page
      wide
      kicker="Two-minute tour"
      title={<>Five stops, <em>all on chain.</em></>}
      lede={<p>Everything Imprest shows comes from {isDeployed() ? <>the realm at <span className="break-all font-mono text-[0.9em]">{realmPath(DEPLOYER)}</span></> : "its realm"} on {NETS[net].chainId}. Here is where to look.</p>}
    >
      <div className="mb-6">
        <NetPicker />
      </div>
      {!isDeployed() && (
        <div className="mb-6">
          <Notice tone="info">The realm is being deployed. Until then the links below point at gnoweb and the source on GitHub is the reference.</Notice>
        </div>
      )}
      <ol className="grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-6">
        {stops.map((s, i) => {
          const hot = s.href === "/break";
          return (
            <li key={s.n} className={i < 3 ? "lg:col-span-2" : "lg:col-span-3"}>
              <article
                className={`group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-sheet)] border p-6 shadow-[var(--shadow-sheet)] transition-transform duration-300 hover:-translate-y-0.5 sm:p-7 ${
                  hot ? "border-ink bg-ink text-paper night:border-night-line night:bg-night-raised" : "border-hairline bg-paper-raised/90 text-ink"
                }`}
              >
                <span
                  aria-hidden
                  className={`pointer-events-none absolute -right-2 -top-6 font-display text-[7.5rem] italic leading-none tracking-[-0.06em] ${hot ? "text-paper/10" : "text-brass/15"}`}
                >
                  {s.n}
                </span>
                <p className={`kicker relative ${hot ? "text-brass" : "text-brass-ink"}`}>Stop {s.n}</p>
                <h2 className="relative mt-3 font-display text-[1.85rem] leading-[1.05] tracking-[-0.015em]">{s.title}</h2>
                <p className={`relative mt-3 grow leading-relaxed ${hot ? "text-paper/75" : "text-ink-soft"}`}>{s.body}</p>
                <div className="relative mt-6 border-t border-dashed border-current/20 pt-4">
                  {s.href.startsWith("/") ? (
                    <a href={s.href} className="inline-flex items-center gap-2 text-sm font-medium text-brass underline decoration-brass/40 underline-offset-4">
                      {s.link} <span aria-hidden>→</span>
                    </a>
                  ) : (
                    <GnowebLink href={s.href}>{s.link}</GnowebLink>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ol>
      <Panel title="How a card is made" className="mt-8">
        <p className="text-ink-soft">
          The owner signs one transaction with two messages. The first creates a session key on the chain with four fields: the paths it
          may call (<code className="break-all font-mono text-sm">vm/exec:{realmPath(DEPLOYER)}</code>), a spend limit, a spend period of 86,400
          seconds and an end time. The second registers that key&apos;s address as a card in the book. The staff phone signs with the
          session key; the chain runs the call as the owner, so the money leaves the owner&apos;s wallet only when the staff member pays.
        </p>
      </Panel>
    </Page>
  );
}
