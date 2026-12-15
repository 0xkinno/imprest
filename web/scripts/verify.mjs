#!/usr/bin/env node
// Independent check of a live Imprest book.
//
// It reads only what the chain itself answers (vm/qeval on the realm, the
// owner's session accounts, the realm's bank balance) and recomputes the
// book from its own payment rows. It shares no code with the web app and
// trusts none of the realm's running totals: every total is added up again
// here and compared.
//
//   node web/scripts/verify.mjs [owner] [--net onyx|mainnet] [--deployer g1...] [--json out.json]
//
// Exit code 0 means every check held.

import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : dflt;
};
const positional = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));

const DEPLOYER = flag("deployer", process.env.IMPREST_DEPLOYER ?? "g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu");
const OWNER = positional[0] ?? DEPLOYER;
const NET = flag("net", "onyx");
const RPC = { onyx: "https://rpc.onyx.testnets.gno.land:443", mainnet: "https://rpc.gno.land:443" }[NET];
const PKG = `gno.land/r/${DEPLOYER}/imprest`;
const OUT = flag("json", "");
const DAYS = Number(flag("days", "45"));

if (!RPC) throw new Error(`unknown network ${NET}`);

// ---- chain access ---------------------------------------------------------

async function rpc(method, params) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(RPC, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      if (!res.ok) throw new Error(`node answered ${res.status}`);
      const j = await res.json();
      if (j.error) throw new Error(j.error.data || j.error.message);
      return j.result;
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
}

async function abci(path, data = "") {
  const r = await rpc("abci_query", { path, data: Buffer.from(data).toString("base64"), height: "0", prove: false });
  const base = r?.response?.ResponseBase ?? {};
  if (base.Error) throw new Error(base.Log || JSON.stringify(base.Error));
  return base.Data ? Buffer.from(base.Data, "base64").toString("utf8") : "";
}

function unquoteGo(out) {
  const m = out.match(/^\("((?:[^"\\]|\\.)*)" string\)/s);
  if (!m) throw new Error(`unexpected qeval answer: ${out.slice(0, 80)}`);
  const s = m[1].replace(/\\x([0-9a-fA-F]{2})/g, "\\u00$1").replace(/\\a/g, "\\u0007").replace(/\\v/g, "\\u000b").replace(/\\'/g, "'");
  return JSON.parse(`"${s}"`);
}

const q = async (expr) => JSON.parse(unquoteGo(await abci("vm/qeval", `${PKG}.${expr}`)));

// ---- bech32, for the realm's own address ----------------------------------

const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
function polymod(values) {
  const G = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of values) {
    const b = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((b >> i) & 1) chk ^= G[i];
  }
  return chk;
}
function bech32(hrp, bytes) {
  const words = [];
  let acc = 0;
  let bits = 0;
  for (const b of bytes) {
    acc = (acc << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      words.push((acc >> bits) & 31);
    }
  }
  if (bits > 0) words.push((acc << (5 - bits)) & 31);
  const hrpx = [...hrp].map((c) => c.charCodeAt(0) >> 5).concat([0], [...hrp].map((c) => c.charCodeAt(0) & 31));
  const mod = polymod(hrpx.concat(words, [0, 0, 0, 0, 0, 0])) ^ 1;
  const sum = [0, 1, 2, 3, 4, 5].map((i) => (mod >> (5 * (5 - i))) & 31);
  return hrp + "1" + words.concat(sum).map((w) => CHARSET[w]).join("");
}
// Gno derives a realm's address from its package path.
const realmAddress = (pkg) => bech32("g", createHash("sha256").update(`pkgPath:${pkg}`).digest().subarray(0, 20));

// ---- checks ---------------------------------------------------------------

const checks = [];
const check = (id, title, ok, detail) => {
  checks.push({ id, title, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${id}  ${title}${detail ? `  (${detail})` : ""}`);
};

function days(n) {
  const out = [];
  const now = Date.now();
  for (let i = n; i >= 0; i--) out.push(new Date(now - i * 86400_000).toISOString().slice(0, 10));
  return out;
}

const status = await rpc("status", {});
const height = Number(status?.sync_info?.latest_block_height ?? 0);
console.log(`Imprest check on ${NET}, block ${height}\nrealm ${PKG}\nbook  ${OWNER}\n`);

const book = await q(`BookJSON("${OWNER}")`);
if (!book) {
  check("V0", "the book exists", false, "no book for this owner");
  finish();
}

// Every payment row, read day by day straight from the realm.
const rows = [];
for (const d of days(DAYS)) rows.push(...(await q(`DaySheetJSON("${OWNER}","${d}")`)));
rows.sort((a, b) => a.seq - b.seq);

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const byCard = new Map();
for (const p of rows) if (!p.via_owner) byCard.set(p.card, [...(byCard.get(p.card) ?? []), p]);

check("V1", "every payment row is accounted for in the book total", sum(rows.map((p) => p.amount)) === book.paid && rows.length === book.payments,
  `${rows.length} rows, ${sum(rows.map((p) => p.amount))} ugnot; book says ${book.payments} payments, ${book.paid} ugnot`);

check("V2", "payment numbers run 1, 2, 3 with no gap", rows.every((p, i) => p.seq === i + 1), `${rows.length} rows`);

const cardOk = book.cards.every((c) => {
  const mine = byCard.get(c.addr) ?? [];
  return sum(mine.map((p) => p.amount)) === c.paid && mine.length === c.count;
});
check("V3", "each card's own total matches its payment rows", cardOk, `${book.cards.length} cards`);

const listed = new Map(book.suppliers.map((s) => [s.addr, s]));
const offList = rows.filter((p) => !p.via_owner && !listed.has(p.supplier));
check("V4", "every card payment went to a listed supplier", offList.length === 0, offList.length ? `${offList.length} rows to unlisted addresses` : `${listed.size} suppliers listed`);

const overCap = rows.filter((p) => !p.via_owner && listed.has(p.supplier) && p.amount > listed.get(p.supplier).cap);
check("V5", "no card payment is above its supplier's cap", overCap.length === 0, overCap.length ? `${overCap.length} rows over cap` : "");

const badText = rows.filter((p) => p.purpose.length < 3 || p.purpose.length > 80 || (p.receipt && !/^[0-9a-f]{64}$/.test(p.receipt)));
check("V6", "every payment says what it was for; receipts are fingerprints only", badText.length === 0, badText.length ? `${badText.length} rows` : "");

// The chain's own lock on each card.
const want = `vm/exec:${PKG}`;
const sessions = [];
for (const c of book.cards) {
  const raw = (await abci(`auth/accounts/${OWNER}/session/${c.addr}`).catch(() => "")).trim();
  if (!raw || raw === "null") {
    sessions.push({ card: c.addr, found: false });
    continue;
  }
  const j = JSON.parse(raw);
  const base = j.BaseSessionAccount ?? j.base_session_account ?? j;
  const acc = base.BaseAccount ?? base.base_account ?? base;
  const paths = j.allow_paths ?? base.allow_paths ?? acc.allow_paths ?? [];
  const lim = Number(String(base.spend_limit ?? "").replace(/ugnot$/, "")) || 0;
  const used = Number(String(base.spend_used ?? "").replace(/ugnot$/, "")) || 0;
  sessions.push({ card: c.addr, found: true, paths, limit: lim, used, expires: Number(base.expires_at ?? 0), period: Number(base.spend_period ?? 0) });
}
const live = sessions.filter((s) => s.found);
check("V7", "each live card may call this realm and nothing else", live.length > 0 && live.every((s) => s.paths.length === 1 && s.paths[0] === want),
  live.map((s) => s.paths.join(",")).join(" | ") || "no live sessions");
check("V8", "no card has spent past its chain limit this period", live.every((s) => s.used <= s.limit),
  live.map((s) => `${s.used}/${s.limit} ugnot`).join(" | "));

const realm = realmAddress(PKG);
const bal = await abci(`bank/balances/${realm}`).catch(() => "");
const ugnot = Number((bal.match(/(\d+)ugnot/) ?? [])[1] ?? 0);
check("V9", "the realm holds no money; payments pass straight through", ugnot === 0, `${realm} holds ${ugnot} ugnot`);

// Each row back to its transaction: the block at the row's height must hold a
// transaction that names this realm and the call that made the row.
var ledger = [];
const blocks = new Map();
let untied = 0;
for (const p of rows) {
  if (!blocks.has(p.height)) {
    const b = await rpc("block", { height: String(p.height) }).catch(() => null);
    blocks.set(p.height, (b?.block?.data?.txs ?? []).map((t) => Buffer.from(t, "base64")));
  }
  const call = p.via_owner ? "Approve" : "Pay";
  const tx = blocks.get(p.height).find((t) => t.includes(PKG) && t.includes(call));
  if (!tx) untied++;
  const hash = tx ? createHash("sha256").update(tx).digest("hex").toUpperCase() : "";
  ledger.push({ seq: p.seq, height: p.height, amount: p.amount, purpose: p.purpose, call, hash });
}
check("V10", "every payment row sits in a transaction that made it", untied === 0, `${rows.length - untied} of ${rows.length} rows tied to a transaction`);
if (ledger.length) {
  console.log("\n  #  block      ugnot  transaction                                                       purpose");
  for (const l of ledger) console.log(`${String(l.seq).padStart(3)}  ${String(l.height).padEnd(9)} ${String(l.amount).padStart(7)}  ${l.hash.padEnd(64)}  ${l.purpose}`);
}

finish();

function finish() {
  const failed = checks.filter((c) => !c.ok).length;
  const report = { net: NET, height, realm: PKG, owner: OWNER, at: new Date().toISOString(), book: book ?? null, sessions, checks, ledger: typeof ledger === "undefined" ? [] : ledger };
  if (OUT) writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log(`\n${checks.length - failed} of ${checks.length} checks held at block ${height}.`);
  process.exit(failed ? 1 : 0);
}
