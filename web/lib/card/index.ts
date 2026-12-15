// The staff side. The card key is made on this phone, kept in this browser's
// IndexedDB and never leaves it. The owner only ever sees the public key.

import { NETS, GAS, realmPath, type NetKey } from "@/lib/config";
import { broadcastCommit, gasPrice, getSession, type Broadcast, type SessionInfo } from "@/lib/chain/rpc";
import { keyFromPrivate, signCall, type CardKey } from "@/lib/card/sign";

const DB = "imprest";
const STORE = "cards";

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function idbGet(key: string): Promise<Uint8Array | undefined> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const r = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    r.onsuccess = () => resolve(r.result as Uint8Array | undefined);
    r.onerror = () => reject(r.error);
  });
}

async function idbPut(key: string, v: Uint8Array): Promise<void> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, "readwrite");
    t.objectStore(STORE).put(v, key);
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}

/** One card key per book per network on this phone, made on first visit. */
export async function loadOrCreateKey(net: NetKey, owner: string): Promise<CardKey> {
  const slot = `${net}:${owner}`;
  let priv = await idbGet(slot);
  if (!priv) {
    priv = crypto.getRandomValues(new Uint8Array(32));
    await idbPut(slot, priv);
  }
  return keyFromPrivate(priv);
}

export function pubToCode(pub33: Uint8Array): string {
  return [...pub33].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function codeToPub(code: string): Uint8Array | null {
  const c = code.trim().toLowerCase();
  if (!/^0[23][0-9a-f]{64}$/.test(c)) return null;
  return Uint8Array.from(c.match(/../g)!.map((h) => parseInt(h, 16)));
}

export type Float = { limit: number; used: number; left: number; resetsAt: number; endsAt: number; ended: boolean };

/** What the chain says this card can still spend today (fees included). */
export function floatOf(s: SessionInfo, now = Date.now() / 1000): Float {
  const limit = Number((s.spend_limit.match(/(\d+)ugnot/) ?? [])[1] ?? 0);
  let used = Number((s.spend_used.match(/(\d+)ugnot/) ?? [])[1] ?? 0);
  const resetsAt = s.spend_reset + s.spend_period;
  if (s.spend_period > 0 && now >= resetsAt) used = 0;
  const ended = s.expires_at > 0 && now >= s.expires_at;
  return { limit, used, left: Math.max(0, limit - used), resetsAt, endsAt: s.expires_at, ended };
}

export type Fee = { gasWanted: number; feeUgnot: number };

export async function feeFor(net: NetKey, func: string): Promise<Fee> {
  const gasWanted = GAS[func] ?? 5_000_000;
  const price = await gasPrice(net);
  return { gasWanted, feeUgnot: Math.ceil(gasWanted * price * 1.1) };
}

/**
 * The storage deposit one payment line holds, at 100 ugnot per byte. The
 * chain counts it against the card's daily float, so the card page warns
 * before a payment the float could not carry. Measured on onyx-1: about
 * 500,000 to 560,000 ugnot per payment on the deployed realm.
 */
export const STORAGE_MARGIN = 600_000;

export type Outcome = { ok: true; tx: Broadcast } | { ok: false; tx?: Broadcast; reason: string };

export async function cardCall(
  net: NetKey,
  owner: string,
  key: CardKey,
  func: "Pay" | "Ask",
  args: string[],
  sendUgnot: number,
): Promise<Outcome> {
  return anyCall(net, owner, key, { pkgPath: realmPath(), func, args, sendUgnot });
}

/**
 * Sign and send any call with the card key. The break page uses this to try
 * things a card should never be able to do, so the chain and the realm can
 * refuse them in public.
 */
export async function anyCall(
  net: NetKey,
  owner: string,
  key: CardKey,
  c: { pkgPath: string; func: string; args: string[]; sendUgnot: number },
): Promise<Outcome> {
  const { pkgPath, func, args, sendUgnot } = c;
  const s = await getSession(net, owner, key.address);
  if (!s) return { ok: false, reason: "This phone has no card in this book yet. Show the owner your card code." };
  const fee = await feeFor(net, func);
  const tx = await signCall({
    chainId: NETS[net].chainId,
    owner,
    card: key,
    accountNumber: s.account_number,
    sequence: s.sequence,
    pkgPath,
    func,
    args,
    sendUgnot,
    gasWanted: fee.gasWanted,
    feeUgnot: fee.feeUgnot,
  });
  const res = await broadcastCommit(net, tx);
  if (res.ok) return { ok: true, tx: res };
  return { ok: false, tx: res, reason: plainReason(res.errorType, res.log) };
}

const REALM_REASONS: [RegExp, string][] = [
  [/imprest: supplier not on the list/i, "Not on the owner's supplier list. Ask the owner instead."],
  [/imprest: over this supplier's cap/i, "That is more than the owner allows for this supplier. Ask the owner instead."],
  [/imprest: card retired/i, "The owner has retired this card."],
  [/imprest: card not in this book/i, "This card is not in the book yet."],
  [/imprest: a card cannot change the book/i, "A card can pay and ask. Only the owner can change the book."],
  [/imprest: say what it was for/i, "Say what the money is for (3 to 80 characters)."],
  [/imprest: ([^\n"]*)/i, "The book refused it: $1."],
];

export function plainReason(type: string | null, log: string): string {
  const t = type ?? "";
  if (/SessionLimitError/.test(t) || /spend limit/i.test(log)) return "Today's float is used up. It refills at the next reset.";
  if (/SessionExpiredError/.test(t) || /expired/i.test(log)) return "This card has reached its end date.";
  if (/SessionNotAllowedError/.test(t) || /not allowed/i.test(log)) return "A card can only pay through Imprest.";
  if (/SessionNotFoundError/.test(t)) return "The owner has retired this card.";
  if (/InsufficientFunds/.test(t)) return "The owner's wallet does not hold enough GNOT right now.";
  for (const [re, msg] of REALM_REASONS) {
    const m = log.match(re);
    if (m) return msg.replace("$1", m[1] ?? "");
  }
  return log.split("\n")[0] || t || "The network refused the payment.";
}
