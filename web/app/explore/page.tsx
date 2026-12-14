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
      <ol className="grid list-none gap-5 p-0 md:grid-cols-2">
        {stops.map((s) => (
          <li key={s.n}>
            <Panel className="h-full">
              <p className="kicker">{s.n}</p>
              <h2 className="mt-3 font-display text-[1.8rem] leading-tight text-ink">{s.title}</h2>
              <p className="mt-2 text-ink-soft">{s.body}</p>
              <div className="mt-4">
                {s.href.startsWith("/") ? (
                  <a href={s.href} className="text-sm font-medium text-navy-600 underline decoration-navy-200 underline-offset-4">
                    {s.link}
                  </a>
                ) : (
                  <GnowebLink href={s.href}>{s.link}</GnowebLink>
                )}
              </div>
            </Panel>
          </li>
        ))}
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
