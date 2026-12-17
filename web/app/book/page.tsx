"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { NETS, gnowebURL, gnowebAddress, isDeployed, type NetKey } from "@/lib/config";
import { readBook, readDay, readRequests, todayUTC, type Book, type Payment, type Request } from "@/lib/chain/imprest";
import { getSession } from "@/lib/chain/rpc";
import * as wallet from "@/lib/adena";
import { codeToPub, floatOf, type Float } from "@/lib/card";
import { addressOfPub, keyFromPrivate } from "@/lib/card/sign";
import { gnot, isAddress, short, toUgnot, dateFromUnix } from "@/lib/format";
import { useApp } from "@/lib/app-state";
import { Button, Field, Figures, FloatBar, GnowebLink, Notice, NetPicker, Page, Panel, TxLink, inputCls } from "@/components/ui";
import { DaySheet } from "@/components/DaySheet";
import { QR } from "@/components/QR";

type Done = { ok: true; what: string; hash: string; height: number } | { ok: false; what: string; reason: string };

// The phone's card code is kept here after issuing, so the owner can end the
// chain session when retiring the card. It is a public key, not a secret.
function codesKey(net: NetKey, owner: string) {
  return `imprest:codes:${net}:${owner}`;
}
function loadCodes(net: NetKey, owner: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(codesKey(net, owner)) ?? "{}");
  } catch {
    return {};
  }
}
function saveCode(net: NetKey, owner: string, addr: string, code: string) {
  const m = loadCodes(net, owner);
  m[addr] = code;
  localStorage.setItem(codesKey(net, owner), JSON.stringify(m));
}

export default function BookPage() {
  const app = useApp();
  const { net, address: owner } = app;
  const [book, setBook] = useState<Book | null | undefined>(undefined);
  const [day, setDay] = useState<Payment[]>([]);
  const [reqs, setReqs] = useState<Request[]>([]);
  const [floats, setFloats] = useState<Record<string, Float | null>>({});
  const [height, setHeight] = useState(0);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const load = useCallback(async () => {
    if (!owner || !isDeployed()) return;
    setLoadErr(null);
    try {
      const b = await readBook(net, owner);
      setBook(b.value);
      setHeight(b.height);
      if (!b.value) return;
      const [d, r] = await Promise.all([readDay(net, owner, todayUTC()), readRequests(net, owner)]);
      setDay(d.value ?? []);
      setReqs(r.value ?? []);
      const f: Record<string, Float | null> = {};
      await Promise.all(
        b.value.cards.map(async (c) => {
          const s = await getSession(net, owner, c.addr).catch(() => null);
          f[c.addr] = s ? floatOf(s) : null;
        }),
      );
      setFloats(f);
    } catch {
      setLoadErr(`Could not read the book from ${NETS[net].chainId} just now.`);
    }
  }, [net, owner]);

  useEffect(() => {
    setBook(undefined);
    void load();
  }, [load]);

  const act = async (what: string, fn: () => Promise<wallet.Sent>) => {
    setBusy(what);
    setDone(null);
    try {
      const r = await fn();
      setDone({ ok: true, what, hash: r.hash, height: r.height });
      await load();
    } catch (e) {
      setDone({ ok: false, what, reason: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  if (!isDeployed()) {
    return (
      <Page kicker="Owner book" title={<>The book opens <em>once the realm is live.</em></>}>
        <Notice>The realm is not on chain yet. Deploy it from the deploy page, then set its address for this site.</Notice>
      </Page>
    );
  }

  if (!owner) {
    return (
      <Page
        kicker="Owner book"
        title={<>Your petty cash, <em>without the envelope.</em></>}
        lede={<p>Connect Adena to open your book. Your wallet signs every change; this page never holds a key.</p>}
      >
        <div className="flex flex-wrap items-center gap-4">
          <Button onClick={() => void app.connect()} busy={app.status === "connecting"}>
            Connect Adena
          </Button>
          <NetPicker />
        </div>
        {app.walletError && (
          <div className="mt-5 max-w-xl">
            <Notice tone="refused">{app.walletError}</Notice>
          </div>
        )}
      </Page>
    );
  }

  return (
    <Page
      wide
      kicker={`Owner book · ${NETS[net].chainId}`}
      title={book ? <>{book.name}</> : <>Open your book</>}
      lede={
        book ? (
          <p>
            {gnot(book.paid)} GNOT paid in {book.payments} payments. {book.open_requests} open request{book.open_requests === 1 ? "" : "s"}.
          </p>
        ) : undefined
      }
      aside={
        book ? (
          <Figures
            items={[
              { value: gnot(book.paid), label: "GNOT paid" },
              { value: book.payments, label: "Payments" },
              { value: book.open_requests, label: "Requests" },
            ]}
          />
        ) : undefined
      }
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <NetPicker />
        {book && <GnowebLink href={gnowebURL(net, `book/${owner}`)}>This book on gnoweb</GnowebLink>}
      </div>

      {done && (
        <div className="mb-6">
          {done.ok ? (
            <Notice tone="ok">
              {done.what}: done. <TxLink net={net} hash={done.hash} height={done.height} />
            </Notice>
          ) : (
            <Notice tone="refused">
              {done.what}: {done.reason}
            </Notice>
          )}
        </div>
      )}
      {loadErr && (
        <div className="mb-6">
          <Notice tone="refused">{loadErr}</Notice>
        </div>
      )}

      {book === undefined && !loadErr && <p className="text-ink-faint">Reading the book…</p>}
      {net === "mainnet" && owner === DEMO_OWNER && (book === null || (book && book.cards.length === 0)) && (
        <MainnetSetup
          busy={busy}
          owner={owner}
          opened={!!book}
          listed={book?.suppliers.map((x) => x.addr) ?? []}
          onSetUp={(o) =>
            act("Set up the mainnet book", async () => {
              const r = await wallet.setUpDemo(net, {
                owner,
                bookName: o.bookName,
                openBook: book === null,
                listSupplier: !book?.suppliers.some((x) => x.addr === o.supplier.addr),
                supplier: o.supplier,
                card: o.card,
              });
              saveCode(net, owner, o.card.addr, o.code);
              return r;
            })
          }
        />
      )}
      {net === "onyx" && owner === DEMO_OWNER && (book === null || (book && book.cards.length === 0)) && (
        <DemoSetup
          busy={busy}
          opened={!!book}
          onSetUp={(card) =>
            act("Set up the demo book", () =>
              wallet.setUpDemo(net, {
                ...DEMO,
                owner,
                openBook: book === null,
                listSupplier: !book?.suppliers.some((x) => x.addr === DEMO.supplier.addr),
                card: { ...DEMO.card, ...card },
              }),
            )
          }
        />
      )}
      {book === null && <OpenBook busy={busy} onOpen={(name) => act("Open the book", () => wallet.openBook(net, owner, name))} />}

      {book && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Today book={book} day={day} floats={floats} height={height} net={net} />
            <Requests
              reqs={reqs.filter((r) => r.status === "open")}
              book={book}
              busy={busy}
              onApprove={(r, list, cap) => act(`Approve request ${r.id}`, () => wallet.approve(net, owner, r.id, r.amount, list, cap))}
              onDecline={(r) => act(`Decline request ${r.id}`, () => wallet.decline(net, owner, r.id))}
            />
            <Suppliers
              book={book}
              busy={busy}
              onAdd={(a, n, c) => act("List the supplier", () => wallet.addSupplier(net, owner, a, n, c))}
              onRemove={(a) => act("Remove the supplier", () => wallet.removeSupplier(net, owner, a))}
            />
          </div>
          <div className="space-y-6 lg:col-span-5">
            <Cards
              book={book}
              floats={floats}
              net={net}
              owner={owner}
              busy={busy}
              onIssue={(o) =>
                act("Issue the card", async () => {
                  const r = await wallet.issueCard(net, { owner, ...o });
                  saveCode(net, owner, o.cardAddr, o.code);
                  return r;
                })
              }
              onRetire={(addr) =>
                act("Retire the card", () => {
                  const code = loadCodes(net, owner)[addr];
                  return wallet.retireCard(net, owner, addr, code ? codeToPub(code) : null);
                })
              }
            />
          </div>
        </div>
      )}
    </Page>
  );
}

// The public demo book. Its owner is the site's operator; its card is the one
// whose key the break page publishes. The supplier is gno.land's well-known
// public test address, so demo payments go somewhere anyone can look up.
const DEMO_OWNER = process.env.NEXT_PUBLIC_BREAK_OWNER ?? "";
const DEMO_KEY = process.env.NEXT_PUBLIC_BREAK_KEY ?? "";
const DEMO = {
  bookName: "Kinnoski's Kitchen",
  supplier: { addr: "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5", name: "Mama Bisi, peppers", capUgnot: 500_000 },
  card: { label: "Public test card", dailyUgnot: 3_000_000, days: 60 },
};

function DemoSetup({ busy, opened, onSetUp }: { busy: string | null; opened: boolean; onSetUp: (card: { addr: string; pub33: Uint8Array }) => void }) {
  const [card, setCard] = useState<{ addr: string; pub33: Uint8Array } | null>(null);
  useEffect(() => {
    const hex = DEMO_KEY.match(/^[0-9a-f]{64}$/i) ? DEMO_KEY : "";
    if (!hex) return;
    const priv = Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16)));
    void keyFromPrivate(priv).then((k) => setCard({ addr: k.address, pub33: k.pub33 }));
  }, []);
  return (
    <Panel title="One signature finishes the demo" className="mb-8 max-w-2xl ring-2 ring-brass/60">
      <p className="mb-4 text-ink-soft">
        One signature {opened ? "finishes your book: it" : `opens ${DEMO.bookName},`} lists {DEMO.supplier.name} with a {gnot(DEMO.supplier.capUgnot)} GNOT ceiling, and issues the public
        card from the break page with a {gnot(DEMO.card.dailyUgnot)} GNOT daily float for {DEMO.card.days} days. Only the book&apos;s
        own wallet can do these three things, so they come in one approval. Everything after it runs without your wallet.
      </p>
      <Button disabled={!card} busy={busy === "Set up the demo book"} onClick={() => card && onSetUp(card)}>
        Set up the demo in one signature
      </Button>
    </Panel>
  );
}

// Mainnet: the same one signature, but nothing about it is public. The card
// key is made on the staff phone and stays there; the supplier is an address
// the owner names, such as a second account in their own Adena. The float and
// the ceiling are kept small because the GNOT is real.
const MAINNET = { capUgnot: 200_000, dailyUgnot: 900_000, days: 14, label: "Tunde, market runs" };
// Measured with gno v1.8.1 filetests on the paged ledger: opening a book keeps
// about 6,300 bytes, one supplier and one card about 4,340 more.
const SETUP_BYTES = 10_642;

function MainnetSetup({
  busy,
  owner,
  opened,
  listed,
  onSetUp,
}: {
  busy: string | null;
  owner: string;
  opened: boolean;
  listed: string[];
  onSetUp: (o: {
    bookName: string;
    code: string;
    supplier: { addr: string; name: string; capUgnot: number };
    card: { addr: string; pub33: Uint8Array; label: string; dailyUgnot: number; days: number };
  }) => void;
}) {
  const [bookName, setBookName] = useState("Kinnoski's Kitchen");
  const [supAddr, setSupAddr] = useState(listed[0] ?? "");
  const [supName, setSupName] = useState("Mama Bisi, peppers");
  const [code, setCode] = useState("");
  const pub = codeToPub(code);
  const cardAddr = pub ? addressOfPub(pub) : "";
  const sup = supAddr.trim();
  const supOk = isAddress(sup) && sup !== owner && sup !== cardAddr;
  const ok = !!pub && supOk && bookName.trim().length >= 1 && supName.trim().length >= 1;
  return (
    <Panel title="Set up your mainnet book in one signature" className="mb-8 max-w-2xl ring-2 ring-brass/60">
      <p className="mb-4 text-ink-soft">
        One signature {opened ? "finishes your book: it" : "opens your book,"} lists one supplier with a {gnot(MAINNET.capUgnot)} GNOT ceiling, and
        issues one card with a {gnot(MAINNET.dailyUgnot)} GNOT daily float for {MAINNET.days} days. The card&apos;s key stays on the phone
        that made it.
      </p>
      <div className="grid gap-4">
        {!opened && (
          <Field label="Book name">
            <input className={inputCls} value={bookName} maxLength={48} onChange={(e) => setBookName(e.target.value)} />
          </Field>
        )}
        <Field label="Supplier address (a second account in your own Adena works)">
          <input className={`${inputCls} font-mono`} value={supAddr} onChange={(e) => setSupAddr(e.target.value)} placeholder="g1…" />
        </Field>
        <Field label="Supplier name">
          <input className={inputCls} value={supName} maxLength={48} onChange={(e) => setSupName(e.target.value)} />
        </Field>
        <Field label="Card code from the staff phone">
          <input className={`${inputCls} font-mono`} value={code} onChange={(e) => setCode(e.target.value)} placeholder="02… or 03…" />
        </Field>
        {cardAddr && <p className="font-mono text-xs text-ink-soft">card {cardAddr}</p>}
        {sup && !supOk && <p className="text-sm text-refused">Use a g1 address that is not this wallet and not the card.</p>}
      </div>
      <p className="mt-4 text-sm text-ink-soft">
        It keeps about {gnot(SETUP_BYTES * 100)} GNOT as the chain&apos;s storage deposit, plus a small network fee that Adena shows before you approve.
      </p>
      <Button
        className="mt-5"
        disabled={!ok}
        busy={busy === "Set up the mainnet book"}
        onClick={() =>
          pub &&
          onSetUp({
            bookName: bookName.trim(),
            code: code.trim().toLowerCase(),
            supplier: { addr: sup, name: supName.trim(), capUgnot: MAINNET.capUgnot },
            card: { addr: cardAddr, pub33: pub, label: MAINNET.label, dailyUgnot: MAINNET.dailyUgnot, days: MAINNET.days },
          })
        }
      >
        Set up in one signature
      </Button>
    </Panel>
  );
}

function OpenBook({ busy, onOpen }: { busy: string | null; onOpen: (name: string) => void }) {
  const [name, setName] = useState("");
  const ok = name.trim().length >= 1 && name.trim().length <= 48;
  return (
    <Panel title="Name your book" className="max-w-xl">
      <p className="mb-4 text-ink-soft">One book per wallet. The name shows on every card and on gnoweb.</p>
      <Field label="Book name">
        <input className={inputCls} value={name} maxLength={48} onChange={(e) => setName(e.target.value)} placeholder="Ngozi's Kitchen" />
      </Field>
      <Button className="mt-5" disabled={!ok} busy={busy === "Open the book"} onClick={() => onOpen(name.trim())}>
        Open the book
      </Button>
    </Panel>
  );
}

function Today({ book, day, floats, height, net }: { book: Book; day: Payment[]; floats: Record<string, Float | null>; height: number; net: NetKey }) {
  const byCard = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of day) m.set(p.card, (m.get(p.card) ?? 0) + p.amount);
    return book.cards
      .filter((c) => !c.retired)
      .map((c) => {
        const f = floats[c.addr];
        return {
          key: c.addr,
          label: c.label,
          value: m.get(c.addr) ?? 0,
          note: f ? (f.ended ? "card ended" : `${gnot(f.left)} GNOT left on the chain`) : "no session yet",
        };
      });
  }, [book, day, floats]);
  const bySupplier = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of day) m.set(p.supplier, (m.get(p.supplier) ?? 0) + p.amount);
    return [...m.entries()].map(([a, v]) => ({
      key: a,
      label: book.suppliers.find((s) => s.addr === a)?.name ?? short(a),
      value: v,
      note: short(a, 8, 4),
    }));
  }, [book, day]);
  const total = day.reduce((s, p) => s + p.amount, 0);
  return (
    <Panel
      title={<>Today&apos;s sheet</>}
      aside={<span className="font-mono text-[0.7rem] text-ink-faint">{todayUTC()} UTC · read at block {height.toLocaleString("en-US")}</span>}
    >
      <p className="mb-5 font-display text-4xl text-ink">
        {gnot(total)} <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-faint">GNOT in {day.length} payments</span>
      </p>
      <h3 className="kicker mb-3">By card</h3>
      <DaySheet rows={byCard} title="Spent today by card" empty="No cards yet." />
      <h3 className="kicker mb-3 mt-7">By supplier</h3>
      <DaySheet rows={bySupplier} title="Paid today by supplier" empty="Nobody paid yet today." />
      {day.length > 0 && (
        <ul className="mt-6 divide-y divide-hairline border-t border-hairline">
          {day.slice(-8).reverse().map((p) => (
            <li key={p.seq} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
              <span className="text-ink">
                {p.purpose}
                {p.request > 0 && <span className="ml-2 font-mono text-[0.7rem] text-brass-ink">request {p.request}</span>}
              </span>
              <span className="font-mono text-ink-soft">
                {gnot(p.amount)} · <a className="underline decoration-hairline-strong underline-offset-2" href={gnowebAddress(net, p.supplier)} target="_blank" rel="noreferrer">{short(p.supplier)}</a>
                {p.receipt && <span title={p.receipt}> · receipt {p.receipt.slice(0, 8)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Suppliers({ book, busy, onAdd, onRemove }: { book: Book; busy: string | null; onAdd: (a: string, n: string, cap: number) => void; onRemove: (a: string) => void }) {
  const [addr, setAddr] = useState("");
  const [name, setName] = useState("");
  const [cap, setCap] = useState("2");
  const capU = toUgnot(cap);
  const ok = isAddress(addr) && name.trim().length >= 1 && name.trim().length <= 48 && capU !== null;
  return (
    <Panel title="Suppliers" aside={<span className="font-mono text-[0.7rem] text-ink-faint">{book.suppliers.length} listed</span>}>
      {book.suppliers.length > 0 && (
        <ul className="mb-6 divide-y divide-hairline border-y border-hairline">
          {book.suppliers.map((s) => (
            <li key={s.addr} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-ink">{s.name}</p>
                <p className="font-mono text-[0.7rem] text-ink-faint">
                  {short(s.addr, 8, 4)} · up to {gnot(s.cap)} a payment · paid {gnot(s.paid)} in {s.count}
                </p>
              </div>
              <Button tone="danger" busy={busy === "Remove the supplier"} onClick={() => onRemove(s.addr)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Supplier address">
          <input className={`${inputCls} font-mono text-sm`} value={addr} onChange={(e) => setAddr(e.target.value.trim())} placeholder="g1…" />
        </Field>
        <Field label="Name">
          <input className={inputCls} value={name} maxLength={48} onChange={(e) => setName(e.target.value)} placeholder="Mama Bisi, peppers" />
        </Field>
        <Field label="Most for one payment (GNOT)">
          <input className={inputCls} inputMode="decimal" value={cap} onChange={(e) => setCap(e.target.value)} />
        </Field>
        <div className="flex items-end">
          <Button disabled={!ok} busy={busy === "List the supplier"} onClick={() => capU && onAdd(addr, name.trim(), capU)}>
            List supplier
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function Cards(props: {
  book: Book;
  floats: Record<string, Float | null>;
  net: NetKey;
  owner: string;
  busy: string | null;
  onIssue: (o: { cardAddr: string; cardPub33: Uint8Array; code: string; label: string; dailyUgnot: number; days: number }) => void;
  onRetire: (addr: string) => void;
}) {
  const { book, floats, net, owner, busy } = props;
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [daily, setDaily] = useState("5");
  const [days, setDays] = useState("30");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const pub = codeToPub(code);
  const cardAddr = pub ? addressOfPub(pub) : "";
  const dailyU = toUgnot(daily);
  const nDays = Number(days);
  const ok = !!pub && label.trim().length >= 1 && label.trim().length <= 48 && dailyU !== null && Number.isInteger(nDays) && nDays >= 1 && nDays <= 365;
  const link = `${origin}/card/${owner}?net=${net}`;
  return (
    <>
      <Panel title="Cards" aside={<span className="font-mono text-[0.7rem] text-ink-faint">{book.cards.filter((c) => !c.retired).length} active</span>}>
        {book.cards.length === 0 && <p className="text-sm text-ink-faint">No cards yet. Issue the first one below.</p>}
        <ul className="space-y-4">
          {book.cards.map((c) => {
            const f = floats[c.addr];
            return (
              <li key={c.addr} className={`tilt-card rounded-[var(--radius-control)] border border-hairline p-4 ${c.retired ? "opacity-60" : "hover:[box-shadow:0_0_0_1px_rgb(90_209_230/0.25),0_16px_40px_-20px_rgb(52_80_127/0.6)]"}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-display text-2xl text-ink">{c.label}</p>
                  <span className="font-mono text-[0.7rem] text-ink-faint">{c.retired ? "retired" : f?.ended ? "ended" : "active"}</span>
                </div>
                <p className="mt-1 font-mono text-[0.7rem] text-ink-faint">
                  {short(c.addr, 8, 4)} · spent {gnot(c.paid)} in {c.count}
                  {f && !c.retired ? ` · ends ${dateFromUnix(f.endsAt)}` : ""}
                </p>
                {f && !c.retired && (
                  <div className="mt-3">
                    <FloatBar limit={f.limit} used={f.limit - f.left} />
                  </div>
                )}
                {!c.retired && (
                  <Button tone="danger" className="mt-3" busy={busy === "Retire the card"} onClick={() => props.onRetire(c.addr)}>
                    Retire card
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Issue a card">
        <ol className="mb-5 list-decimal space-y-1.5 pl-5 text-sm text-ink-soft">
          <li>Your staff member scans this code on their phone. Their phone makes the card key and shows a card code.</li>
          <li>Paste that code here, name the card and set its daily float.</li>
          <li>Sign once in Adena. The card is live.</li>
        </ol>
        {origin && (
          <div className="mb-5 flex flex-wrap items-center gap-4">
            <QR text={link} label="Card link for staff phones" size={148} />
            <p className="min-w-0 flex-1 break-all font-mono text-[0.7rem] text-ink-faint">{link}</p>
          </div>
        )}
        <div className="grid gap-4">
          <Field label="Card code from the phone" hint={pub ? `card address ${short(cardAddr, 8, 4)}` : "66 characters, starts with 02 or 03"}>
            <input className={`${inputCls} font-mono text-sm`} value={code} onChange={(e) => setCode(e.target.value.trim())} placeholder="02…" />
          </Field>
          <Field label="Card name">
            <input className={inputCls} value={label} maxLength={48} onChange={(e) => setLabel(e.target.value)} placeholder="Tunde, market runs" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Daily float (GNOT)" hint="gas counts against it">
              <input className={inputCls} inputMode="decimal" value={daily} onChange={(e) => setDaily(e.target.value)} />
            </Field>
            <Field label="Works for (days)">
              <input className={inputCls} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
            </Field>
          </div>
          <Button
            disabled={!ok}
            busy={busy === "Issue the card"}
            onClick={() => pub && dailyU && props.onIssue({ cardAddr, cardPub33: pub, code, label: label.trim(), dailyUgnot: dailyU, days: nDays })}
          >
            Issue card in one signature
          </Button>
        </div>
      </Panel>
    </>
  );
}

function Requests(props: {
  reqs: Request[];
  book: Book;
  busy: string | null;
  onApprove: (r: Request, list: boolean, cap: number) => void;
  onDecline: (r: Request) => void;
}) {
  const { reqs, book, busy } = props;
  return (
    <Panel title="Requests" aside={<span className="font-mono text-[0.7rem] text-ink-faint">{reqs.length} open</span>}>
      {reqs.length === 0 && <p className="text-sm text-ink-faint">Nothing waiting on you.</p>}
      <ul className="space-y-4">
        {reqs.map((r) => (
          <RequestRow key={r.id} r={r} book={book} busy={busy} onApprove={props.onApprove} onDecline={props.onDecline} />
        ))}
      </ul>
    </Panel>
  );
}

function RequestRow({ r, book, busy, onApprove, onDecline }: { r: Request; book: Book; busy: string | null; onApprove: (r: Request, list: boolean, cap: number) => void; onDecline: (r: Request) => void }) {
  const listed = book.suppliers.some((s) => s.addr === r.supplier);
  const [list, setList] = useState(false);
  const [cap, setCap] = useState(gnot(r.amount));
  const capU = toUgnot(cap);
  const card = book.cards.find((c) => c.addr === r.card);
  return (
    <li className="rounded-[var(--radius-control)] border border-hairline p-4">
      <p className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-display text-2xl text-ink">{gnot(r.amount)} GNOT</span>
        <span className="font-mono text-[0.7rem] text-ink-faint">request {r.id} · {card?.label ?? short(r.card)}</span>
      </p>
      <p className="mt-1 text-ink-soft">
        {r.purpose} · to {r.name || short(r.supplier)} {!listed && <span className="font-mono text-[0.7rem] text-brass-ink">not on your list</span>}
      </p>
      {!listed && (
        <label className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={list} onChange={(e) => setList(e.target.checked)} className="size-4 accent-navy-600" />
          Also add them to the list, up to
          <input className="w-24 rounded-md border border-hairline-strong bg-paper px-2 py-1 text-ink" value={cap} onChange={(e) => setCap(e.target.value)} disabled={!list} />
          GNOT a payment
        </label>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button busy={busy === `Approve request ${r.id}`} disabled={list && capU === null} onClick={() => onApprove(r, list, list ? capU ?? 0 : 0)}>
          Approve and pay {gnot(r.amount)}
        </Button>
        <Button tone="quiet" busy={busy === `Decline request ${r.id}`} onClick={() => onDecline(r)}>
          Decline
        </Button>
      </div>
    </li>
  );
}
