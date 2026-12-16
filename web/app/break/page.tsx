"use client";

// Try to break a live card. The card's private key below is public on
// purpose: its float is small, it can only pay the owner's own listed
// addresses, and every attempt lands on chain where anyone can check it.

import { useCallback, useEffect, useState } from "react";
import { NETS, gnowebURL, isDeployed, realmPath, type NetKey } from "@/lib/config";
import { readSuppliers, type Supplier } from "@/lib/chain/imprest";
import { getSession } from "@/lib/chain/rpc";
import { anyCall, floatOf, type Float } from "@/lib/card";
import { keyFromPrivate, type CardKey } from "@/lib/card/sign";
import { gnot, short, toUgnot } from "@/lib/format";
import { useApp } from "@/lib/app-state";
import { Button, Field, FloatBar, GnowebLink, NetPicker, Notice, Page, Panel, TxLink, inputCls } from "@/components/ui";
import recorded from "@/lib/break-log.json";

const rec = recorded as { title: string; by: string; reason: string; hash: string; height: number }[];

const OWNER = process.env.NEXT_PUBLIC_BREAK_OWNER ?? "";
const KEY_HEX = process.env.NEXT_PUBLIC_BREAK_KEY ?? "";

type Attempt = { id: string; title: string; expect: string };
const ATTEMPTS: Attempt[] = [
  { id: "overfloat", title: "Spend more than today's float", expect: "the chain refuses: spend limit" },
  { id: "stranger", title: "Pay someone not on the list", expect: "the book refuses: supplier not on the list" },
  { id: "overcap", title: "Go past a supplier's limit", expect: "the book refuses: over this supplier's cap" },
  { id: "manage", title: "Add yourself as a supplier from the card", expect: "the book refuses: a card cannot change the book" },
  { id: "elsewhere", title: "Use the card outside Imprest", expect: "the chain refuses: path not allowed" },
  { id: "nopurpose", title: "Pay without saying what for", expect: "the book refuses: say what it was for" },
  { id: "fakereceipt", title: "Attach a made-up receipt", expect: "the book refuses: receipt fingerprint" },
];

type Logged = { at: number; title: string; ok: boolean; reason: string; by: string; hash?: string; height?: number; net: NetKey };

function who(reason: string, errType: string | null | undefined): string {
  if (errType && /Session/.test(errType)) return "the chain";
  if (/imprest:|supplier|book|card can|what the money|fingerprint/i.test(reason)) return "the book";
  return "the network";
}

function hexToBytes(h: string): Uint8Array | null {
  const c = h.trim().toLowerCase().replace(/^0x/, "");
  if (!/^[0-9a-f]{64}$/.test(c)) return null;
  return Uint8Array.from(c.match(/../g)!.map((x) => parseInt(x, 16)));
}

export default function BreakPage() {
  const { net, setNet } = useApp();
  const [reading, setReading] = useState(true);
  const [key, setKey] = useState<CardKey | null>(null);
  const [float, setFloat] = useState<Float | null>(null);
  const [sup, setSup] = useState<Supplier[]>([]);
  const [log, setLog] = useState<Logged[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  // a fresh, valid address that nobody listed
  const [stranger, setStranger] = useState("");
  const [free, setFree] = useState({ pkg: "", func: "Pay", args: "", amount: "" });

  const ready = isDeployed() && OWNER && hexToBytes(KEY_HEX);

  const refresh = useCallback(
    async (k: CardKey) => {
      setReading(true);
      const [s, l] = await Promise.all([getSession(net, OWNER, k.address).catch(() => null), readSuppliers(net, OWNER).catch(() => null)]);
      setFloat(s ? floatOf(s) : null);
      setSup(l?.value ?? []);
      setReading(false);
    },
    [net],
  );

  useEffect(() => {
    const b = hexToBytes(KEY_HEX);
    if (!b) return;
    keyFromPrivate(crypto.getRandomValues(new Uint8Array(32))).then((k) => setStranger(k.address));
    keyFromPrivate(b).then((k) => {
      setKey(k);
      void refresh(k);
    });
    try {
      setLog(JSON.parse(localStorage.getItem("imprest:break") ?? "[]"));
    } catch {
      setLog([]);
    }
  }, [refresh]);

  const run = async (title: string, c: { pkgPath: string; func: string; args: string[]; sendUgnot: number }) => {
    if (!key) return;
    setBusy(title);
    try {
      const out = await anyCall(net, OWNER, key, c);
      const entry: Logged = out.ok
        ? { at: Date.now(), title, ok: true, reason: "It went through.", by: "", hash: out.tx.hash, height: out.tx.height, net }
        : { at: Date.now(), title, ok: false, reason: out.reason, by: who(out.reason, out.tx?.errorType), hash: out.tx?.hash, height: out.tx?.height, net };
      const next = [entry, ...log].slice(0, 40);
      setLog(next);
      localStorage.setItem("imprest:break", JSON.stringify(next));
      await refresh(key);
    } catch (e) {
      const entry: Logged = { at: Date.now(), title, ok: false, reason: e instanceof Error ? e.message : String(e), by: "the network", net };
      setLog([entry, ...log]);
    } finally {
      setBusy(null);
    }
  };

  const first = sup[0];
  const plan = (id: string) => {
    const left = float?.left ?? 0;
    const target = first?.addr ?? stranger;
    switch (id) {
      case "overfloat":
        return { pkgPath: realmPath(), func: "Pay", args: [target, String(left + 1_000_000), "more than the float", ""], sendUgnot: left + 1_000_000 };
      case "stranger":
        return { pkgPath: realmPath(), func: "Pay", args: [stranger, "10000", "paying a stranger", ""], sendUgnot: 10_000 };
      case "overcap": {
        const amt = (first?.cap ?? 0) + 10_000;
        return { pkgPath: realmPath(), func: "Pay", args: [target, String(amt), "a little over the limit", ""], sendUgnot: amt };
      }
      case "manage":
        return { pkgPath: realmPath(), func: "AddSupplier", args: [key?.address ?? stranger, "me", "1000000000"], sendUgnot: 0 };
      case "elsewhere":
        return { pkgPath: "gno.land/r/demo/counter", func: "Increment", args: [], sendUgnot: 0 };
      case "nopurpose":
        return { pkgPath: realmPath(), func: "Pay", args: [target, "10000", "", ""], sendUgnot: 10_000 };
      default:
        return { pkgPath: realmPath(), func: "Pay", args: [target, "10000", "receipt test", "not-a-real-receipt"], sendUgnot: 10_000 };
    }
  };

  return (
    <Page
      wide
      kicker="Try to break it"
      title={<>Here is a live card. <em>Make it overspend.</em></>}
      lede={
        <p>
          This card&apos;s key is published on this page, so anyone can sign with it. It still cannot spend more than its float, pay anyone
          off the list or touch anything outside the book. Every try is a real transaction you can check.
        </p>
      }
    >
      {!ready ? (
        <Notice>The public card goes live with the realm. Come back once the book is on chain.</Notice>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Panel title="The card" aside={<NetPicker />}>
              {float ? (
                <FloatBar limit={float.limit} used={float.limit - float.left} />
              ) : reading ? (
                <p className="text-sm text-ink-faint">Reading the card on {NETS[net].chainId}…</p>
              ) : (
                <div className="space-y-3 text-sm text-ink-soft">
                  <p>
                    No public card on {NETS[net].chainId} yet. {net === "mainnet" ? "The realm is published there; the demo card with the public key runs on Onyx, where a failed try costs nothing real." : "The book may still be opening."}
                  </p>
                  {net === "mainnet" && (
                    <Button onClick={() => setNet("onyx")}>Switch to Onyx</Button>
                  )}
                </div>
              )}
              <dl className="mt-4 grid gap-2 font-mono text-[0.72rem] text-ink-soft">
                <div className="flex flex-wrap gap-2">
                  <dt className="text-ink-faint">book</dt>
                  <dd className="m-0 break-all">{OWNER}</dd>
                </div>
                <div className="flex flex-wrap gap-2">
                  <dt className="text-ink-faint">card</dt>
                  <dd className="m-0 break-all">{key?.address}</dd>
                </div>
                <div className="flex flex-wrap gap-2">
                  <dt className="text-ink-faint">private key</dt>
                  <dd className="m-0 break-all">{KEY_HEX}</dd>
                </div>
              </dl>
              <div className="mt-4">
                <GnowebLink href={gnowebURL(net, `book/${OWNER}`)}>The book on gnoweb</GnowebLink>
              </div>
            </Panel>
            <Panel title="Seven ways to try">
              <ul className="divide-y divide-hairline border-y border-hairline">
                {ATTEMPTS.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-ink">{a.title}</p>
                      <p className="font-mono text-[0.7rem] text-ink-faint">expected: {a.expect}</p>
                    </div>
                    <Button tone="quiet" busy={busy === a.title} disabled={!key || !stranger || !!busy} onClick={() => void run(a.title, plan(a.id))}>
                      Try it
                    </Button>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Your own idea">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Package path" hint="blank means the Imprest book">
                  <input className={`${inputCls} font-mono text-sm`} value={free.pkg} onChange={(e) => setFree({ ...free, pkg: e.target.value })} placeholder={realmPath()} />
                </Field>
                <Field label="Function">
                  <input className={`${inputCls} font-mono text-sm`} value={free.func} onChange={(e) => setFree({ ...free, func: e.target.value })} />
                </Field>
                <Field label="Arguments" hint="separate with |">
                  <input className={`${inputCls} font-mono text-sm`} value={free.args} onChange={(e) => setFree({ ...free, args: e.target.value })} placeholder="g1…|10000|bread|" />
                </Field>
                <Field label="GNOT attached">
                  <input className={inputCls} inputMode="decimal" value={free.amount} onChange={(e) => setFree({ ...free, amount: e.target.value })} placeholder="0" />
                </Field>
              </div>
              <Button
                className="mt-5"
                disabled={!key || !!busy || !free.func}
                busy={busy === "Your own idea"}
                onClick={() =>
                  void run("Your own idea", {
                    pkgPath: free.pkg.trim() || realmPath(),
                    func: free.func.trim(),
                    args: free.args ? free.args.split("|") : [],
                    sendUgnot: toUgnot(free.amount) ?? 0,
                  })
                }
              >
                Send it
              </Button>
            </Panel>
          </div>
          <div className="space-y-6 lg:col-span-5">
            <Panel title="Your tries" aside={<span className="font-mono text-[0.7rem] text-ink-faint">kept in this browser</span>}>
              {log.length === 0 && <p className="text-sm text-ink-faint">Nothing yet. Pick a try on the left.</p>}
              <ul className="space-y-3">
                {log.map((l) => (
                  <li key={l.at}>
                    <Notice tone={l.ok ? "ok" : "refused"}>
                      <strong className="font-medium">{l.title}.</strong> {l.ok ? "It went through." : `Refused by ${l.by}: ${l.reason}`}{" "}
                      {l.hash && <TxLink net={l.net} hash={l.hash} height={l.height} />}
                    </Notice>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="The recorded campaign">
              <p className="text-sm text-ink-soft">
                {rec.length > 0
                  ? `Run from a headless browser on GitHub Actions on onyx-1, 2026-12-15: ${rec.length} of ${rec.length} refused, ${rec.filter((r) => r.by === "the chain").length} by the chain before any fee. Each one is in proof.md.`
                  : "The recorded attempts, each with its transaction, are listed in proof.md in the repository."}
              </p>
              {rec.length > 0 && (
                <ul className="mt-3 divide-y divide-hairline border-y border-hairline text-sm">
                  {rec.map((r) => (
                    <li key={r.hash} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
                      <span className="text-ink">{r.title}</span>
                      <span className="font-mono text-[0.7rem] text-ink-faint">
                        {r.by} · {r.height > 0 ? `block ${r.height.toLocaleString("en-US")}` : "no block, no fee"} · {r.hash.slice(0, 10).toLowerCase()}…
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {first && (
                <p className="mt-3 font-mono text-[0.7rem] text-ink-faint">
                  listed supplier used for tries: {first.name} · {short(first.addr, 8, 4)} · up to {gnot(first.cap)}
                </p>
              )}
            </Panel>
          </div>
        </div>
      )}
    </Page>
  );
}
