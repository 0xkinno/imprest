"use client";

// The staff card. Phone first: one column, the amount in a big serif field,
// the pay button inside the thumb zone. The card key is made and kept on this
// phone; the owner only ever sees its public code.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { NETS, gnowebURL, gnowebAddress, isDeployed } from "@/lib/config";
import { readCard, readSuppliers, type CardView, type Supplier } from "@/lib/chain/imprest";
import { getSession } from "@/lib/chain/rpc";
import { cardCall, feeFor, floatOf, loadOrCreateKey, pubToCode, lineDeposit, type Float } from "@/lib/card";
import type { CardKey } from "@/lib/card/sign";
import { gnot, isAddress, sha256Hex, short, toUgnot, dateFromUnix } from "@/lib/format";
import { useApp } from "@/lib/app-state";
import { Button, Field, FloatBar, GnowebLink, Notice, TxLink, inputCls } from "@/components/ui";
import { QR } from "@/components/QR";

type Result = { ok: true; hash: string; height: number; what: string } | { ok: false; reason: string; hash?: string; height?: number };
const OTHER = "__other__";

export default function CardPage() {
  const params = useParams<{ id: string }>();
  const owner = decodeURIComponent(params.id ?? "");
  const { net } = useApp();
  const [key, setKey] = useState<CardKey | null>(null);
  const [float, setFloat] = useState<Float | null | undefined>(undefined);
  const [view, setView] = useState<CardView | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const refresh = useCallback(
    async (k: CardKey) => {
      try {
        const s = await getSession(net, owner, k.address);
        setFloat(s ? floatOf(s) : null);
        if (!s) return;
        const [v, sup] = await Promise.all([readCard(net, owner, k.address), readSuppliers(net, owner)]);
        setView(v.value);
        setSuppliers(sup.value ?? []);
        setErr(null);
      } catch {
        setErr(`Could not reach ${NETS[net].chainId}. Check the connection and try again.`);
      }
    },
    [net, owner],
  );

  useEffect(() => {
    if (!isAddress(owner)) return;
    let live = true;
    loadOrCreateKey(net, owner)
      .then((k) => {
        if (!live) return;
        setKey(k);
        void refresh(k);
      })
      .catch(() => setErr("This browser could not keep a card key. Private browsing blocks it; open the link in a normal tab."));
    return () => {
      live = false;
    };
  }, [net, owner, refresh]);

  // while waiting for the owner to issue the card, look again every few seconds
  useEffect(() => {
    if (!key || float !== null) return;
    const t = window.setInterval(() => void refresh(key), 6000);
    return () => window.clearInterval(t);
  }, [key, float, refresh]);

  if (!isAddress(owner)) {
    return (
      <Shell>
        <Notice tone="refused">This card link is missing the owner&apos;s address. Ask the owner for the link again.</Notice>
      </Shell>
    );
  }
  if (!isDeployed()) {
    return (
      <Shell>
        <Notice>The book is not on chain yet.</Notice>
      </Shell>
    );
  }

  return (
    <Shell>
      {err && (
        <div className="mb-4">
          <Notice tone="refused">{err}</Notice>
        </div>
      )}
      {!key || float === undefined ? (
        <p className="text-ink-faint">Getting your card ready…</p>
      ) : float === null ? (
        <Pairing code={pubToCode(key.pub33)} owner={owner} />
      ) : (
        <Spend k={key} owner={owner} float={float} view={view} suppliers={suppliers} onDone={() => refresh(key)} />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main id="content" className="mx-auto w-full max-w-md px-5 pb-40 pt-28">
      {children}
    </main>
  );
}

function Pairing({ code, owner }: { code: string; owner: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <section aria-labelledby="pair-title">
      <p className="kicker">Your card · not issued yet</p>
      <h1 id="pair-title" className="mt-3 font-display text-[2.6rem] leading-[1] text-ink">
        Show this to <em className="text-navy-600">the owner.</em>
      </h1>
      <p className="mt-4 text-ink-soft">
        This phone made a card key and kept it here. The owner pastes the code below into their book and signs once. This page
        updates by itself when the card is live.
      </p>
      <div className="mt-6 flex justify-center">
        <QR text={code} label="Your card code" size={216} />
      </div>
      <p className="mt-4 break-all rounded-[var(--radius-control)] border border-hairline bg-paper-raised p-3 font-mono text-xs text-ink">{code}</p>
      <Button
        tone="quiet"
        className="mt-3 w-full"
        onClick={() => {
          void navigator.clipboard?.writeText(code).then(() => setCopied(true));
        }}
      >
        {copied ? "Copied" : "Copy card code"}
      </Button>
      <p className="mt-6 font-mono text-[0.7rem] text-ink-faint">book of {short(owner, 8, 4)}</p>
    </section>
  );
}

function Spend({ k, owner, float, view, suppliers, onDone }: { k: CardKey; owner: string; float: Float; view: CardView | null; suppliers: Supplier[]; onDone: () => Promise<void> }) {
  const { net } = useApp();
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [otherAddr, setOtherAddr] = useState("");
  const [otherName, setOtherName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [receipt, setReceipt] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [fee, setFee] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    feeFor(net, "Pay")
      .then((f) => setFee(f.feeUgnot))
      .catch(() => setFee(0));
  }, [net]);

  const amt = toUgnot(amount);
  const sup = suppliers.find((s) => s.addr === to);
  const other = to === OTHER;
  const overCap = !!sup && amt !== null && amt > sup.cap;
  const asking = other || overCap;
  const recipient = other ? otherAddr.trim() : to;
  const purposeOk = purpose.trim().length >= 3 && purpose.trim().length <= 80;
  const ready = amt !== null && purposeOk && (other ? isAddress(otherAddr) && otherName.trim().length >= 1 : !!sup);
  const pastFloat = amt !== null && !asking && amt + fee + lineDeposit(net) > float.left;
  const retired = view?.card.retired;

  const submit = async () => {
    if (!ready || amt === null) return;
    setBusy(true);
    setResult(null);
    try {
      const out = asking
        ? await cardCall(net, owner, k, "Ask", [recipient, other ? otherName.trim() : sup?.name ?? "", String(amt), purpose.trim()], 0)
        : await cardCall(net, owner, k, "Pay", [recipient, String(amt), purpose.trim(), receipt], amt);
      if (out.ok) {
        setResult({ ok: true, hash: out.tx.hash, height: out.tx.height, what: asking ? "Request sent to the owner." : `Paid ${gnot(amt)} GNOT.` });
        setAmount("");
        setPurpose("");
        setReceipt("");
        if (fileRef.current) fileRef.current.value = "";
      } else {
        setResult({ ok: false, reason: out.reason, hash: out.tx?.hash, height: out.tx?.height });
      }
      await onDone();
    } catch (e) {
      setResult({ ok: false, reason: e instanceof Error ? e.message : "Something went wrong sending it." });
    } finally {
      setBusy(false);
    }
  };

  const recent = useMemo(() => (view?.recent ?? []).slice(-5).reverse(), [view]);
  const openReqs = (view?.requests ?? []).filter((r) => r.status === "open");

  return (
    <section aria-labelledby="card-title">
      <p className="kicker">{view?.book ?? "Book"} · {NETS[net].chainId}</p>
      <h1 id="card-title" className="mt-3 font-display text-[2.4rem] leading-[1] text-ink">
        {view?.card.label ?? "Your card"}
      </h1>
      <div className="mt-6 rounded-[var(--radius-sheet)] border border-hairline bg-paper-raised p-4 shadow-[var(--shadow-sheet)]">
        <FloatBar limit={float.limit} used={float.limit - float.left} />
        <p className="mt-2 font-mono text-[0.68rem] text-ink-faint">
          from the chain&apos;s session account · ends {dateFromUnix(float.endsAt)}
        </p>
      </div>

      {retired || float.ended ? (
        <div className="mt-6">
          <Notice tone="refused">{retired ? "The owner has retired this card." : `This card ended on ${dateFromUnix(float.endsAt)}.`}</Notice>
        </div>
      ) : (
        <form
          className="mt-6 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label className="block">
            <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-faint">Amount (GNOT)</span>
            <input
              className="mt-1 block w-full border-0 border-b border-hairline-strong bg-transparent pb-1 font-display text-[48px] leading-tight text-ink placeholder:text-ink-faint/50 focus:border-navy-500 focus:outline-none"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-describedby="amount-help"
            />
            <span id="amount-help" className="mt-1 block text-xs text-ink-faint">
              about {gnot(fee)} GNOT of gas and up to {gnot(lineDeposit(net))} GNOT held for the record line also come out of today&apos;s float
            </span>
          </label>

          <Field label="Pay to">
            <select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="">Choose a supplier</option>
              {suppliers.map((s) => (
                <option key={s.addr} value={s.addr}>
                  {s.name} · up to {gnot(s.cap)}
                </option>
              ))}
              <option value={OTHER}>Someone not on the list (ask the owner)</option>
            </select>
          </Field>

          {other && (
            <div className="grid gap-4">
              <Field label="Their address">
                <input className={`${inputCls} font-mono text-sm`} value={otherAddr} onChange={(e) => setOtherAddr(e.target.value.trim())} placeholder="g1…" />
              </Field>
              <Field label="Their name">
                <input className={inputCls} value={otherName} maxLength={48} onChange={(e) => setOtherName(e.target.value)} placeholder="Gas refill, Oshodi" />
              </Field>
            </div>
          )}

          <Field label="What it was for">
            <input className={inputCls} value={purpose} maxLength={80} onChange={(e) => setPurpose(e.target.value)} placeholder="2 baskets of tatashe" />
          </Field>

          {!asking && (
            <Field label="Receipt photo (optional)" hint={receipt ? `fingerprint ${receipt.slice(0, 16)}…, the photo stays on this phone` : "only its fingerprint goes on chain"}>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="block w-full rounded-[var(--radius-control)] border border-dashed border-hairline-strong bg-paper-deep/40 p-1.5 text-sm text-ink-soft file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-[var(--radius-control)] file:border-0 file:bg-ink file:px-4 file:font-medium file:text-paper"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  setReceipt(f ? await sha256Hex(await f.arrayBuffer()) : "");
                }}
              />
            </Field>
          )}

          {overCap && <Notice>That is over this supplier&apos;s limit of {gnot(sup!.cap)}. It will go to the owner as a request.</Notice>}
          {pastFloat && <Notice>That goes past what is left today. The chain will refuse it.</Notice>}

          {result && (
            <div role="status" aria-live="polite">
              {result.ok ? (
                <Notice tone="ok">
                  {result.what} <TxLink net={net} hash={result.hash} height={result.height} />
                </Notice>
              ) : (
                <Notice tone="refused">
                  {result.reason} {result.hash && <TxLink net={net} hash={result.hash} height={result.height} />}
                </Notice>
              )}
            </div>
          )}

          {/* thumb zone: pinned to the bottom of the screen on phones */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-paper/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0">
            <div className="mx-auto max-w-md">
              <Button type="submit" data-pay className="h-14 w-full text-base" disabled={!ready} busy={busy}>
                {asking ? "Ask the owner" : amt ? `Pay ${gnot(amt)} GNOT` : "Pay"}
              </Button>
            </div>
          </div>
        </form>
      )}

      {openReqs.length > 0 && (
        <div className="mt-10">
          <h2 className="kicker mb-3">Waiting on the owner</h2>
          <ul className="divide-y divide-hairline border-y border-hairline">
            {openReqs.map((r) => (
              <li key={r.id} className="flex justify-between gap-3 py-3 text-sm">
                <span className="text-ink">{r.purpose}</span>
                <span className="font-mono text-ink-soft">{gnot(r.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-10">
        <h2 className="kicker mb-3">Last payments</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-ink-faint">None yet.</p>
        ) : (
          <ul className="divide-y divide-hairline border-y border-hairline">
            {recent.map((p) => (
              <li key={p.seq} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span className="text-ink">{p.purpose}</span>
                <span className="font-mono text-ink-soft">
                  {gnot(p.amount)} ·{" "}
                  <a className="underline decoration-hairline-strong underline-offset-2" href={gnowebAddress(net, p.supplier)} target="_blank" rel="noreferrer">
                    {short(p.supplier)}
                  </a>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          <GnowebLink href={gnowebURL(net, `card/${owner}/${k.address}`)}>This card on gnoweb</GnowebLink>
        </div>
      </div>
    </section>
  );
}
