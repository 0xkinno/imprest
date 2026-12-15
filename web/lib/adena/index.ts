// The owner's side. Every write goes through the owner's own Adena wallet and
// is signed there; this app never sees the owner's key.

import { GAS, NETS, realmPath, type NetKey } from "@/lib/config";

type AdenaResponse<T = unknown> = { code?: number; status?: string; type?: string; message?: string; data?: T };
type Msg = { type: string; value: Record<string, unknown> };

type Adena = {
  AddEstablish: (name: string) => Promise<AdenaResponse>;
  GetAccount: () => Promise<AdenaResponse<{ address: string; chainId: string; coins: string }>>;
  GetNetwork?: () => Promise<AdenaResponse<{ chainId: string }>>;
  AddNetwork: (p: { chainId: string; chainName: string; rpcUrl: string }) => Promise<AdenaResponse>;
  SwitchNetwork: (chainId: string) => Promise<AdenaResponse>;
  DoContract: (p: { messages: Msg[]; memo?: string }) => Promise<
    AdenaResponse<{ hash?: string; height?: string }>
  >;
  On?: (event: string, cb: (v: unknown) => void) => void;
};

declare global {
  interface Window {
    adena?: Adena;
  }
}

export class WalletError extends Error {}

export function hasAdena(): boolean {
  return typeof window !== "undefined" && !!window.adena;
}

function adena(): Adena {
  if (!hasAdena()) throw new WalletError("Adena is not installed in this browser. Get it at adena.app, then reload.");
  return window.adena!;
}

function ok<T>(r: AdenaResponse<T>, what: string): T {
  if (r.status && r.status !== "success") {
    const t = r.type ?? "";
    if (/REJECT/i.test(t)) throw new WalletError(`${what}: you closed the request in Adena.`);
    throw new WalletError(`${what}: ${r.message || t || "Adena refused"}`);
  }
  return r.data as T;
}

export async function connect(): Promise<string> {
  const a = adena();
  const est = await a.AddEstablish("Imprest");
  if (est.status !== "success" && est.type !== "ALREADY_CONNECTED") ok(est, "Connect");
  const acc = ok(await a.GetAccount(), "Read account");
  return acc.address;
}

export async function currentAccount(): Promise<{ address: string; chainId: string } | null> {
  if (!hasAdena()) return null;
  try {
    const r = await window.adena!.GetAccount();
    if (r.status !== "success" || !r.data) return null;
    return { address: r.data.address, chainId: r.data.chainId };
  } catch {
    return null;
  }
}

export async function ensureNetwork(net: NetKey): Promise<void> {
  const a = adena();
  const n = NETS[net];
  const sw = await a.SwitchNetwork(n.chainId);
  if (sw.status === "success" || sw.type === "REDUNDANT_CHANGE_REQUEST") return;
  if (sw.type === "UNADDED_NETWORK") {
    ok(await a.AddNetwork({ chainId: n.chainId, chainName: n.name, rpcUrl: n.rpc }), "Add network");
    ok(await a.SwitchNetwork(n.chainId), "Switch network");
    return;
  }
  ok(sw, "Switch network");
}

export type Sent = { hash: string; height: number };

// Adena estimates gas itself; `gas` is kept as the measured figure for the docs.
async function send(net: NetKey, messages: Msg[], memo: string, _gas: number): Promise<Sent> {
  await ensureNetwork(net);
  const r = await adena().DoContract({ messages, memo });
  const d = ok(r, memo);
  return { hash: String(d?.hash ?? ""), height: Number(d?.height ?? 0) };
}

function call(owner: string, func: string, args: string[], sendUgnot = 0): Msg {
  return {
    type: "/vm.m_call",
    value: {
      caller: owner,
      send: sendUgnot > 0 ? `${sendUgnot}ugnot` : "",
      max_deposit: "",
      pkg_path: realmPath(),
      func,
      args,
    },
  };
}

/** protobuf PubKeySecp256k1 { key } as base64, the form Adena accepts for session_key.value. */
function sessionKey(pub33: Uint8Array) {
  const bytes = new Uint8Array(2 + pub33.length);
  bytes[0] = 0x0a;
  bytes[1] = pub33.length;
  bytes.set(pub33, 2);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return { type_url: "/tm.PubKeySecp256k1", value: btoa(bin) };
}

export const openBook = (net: NetKey, owner: string, name: string) =>
  send(net, [call(owner, "OpenBook", [name])], "imprest: open book", GAS.OpenBook);

export const addSupplier = (net: NetKey, owner: string, addr: string, name: string, capUgnot: number) =>
  send(net, [call(owner, "AddSupplier", [addr, name, String(capUgnot)])], "imprest: list supplier", GAS.AddSupplier);

export const removeSupplier = (net: NetKey, owner: string, addr: string) =>
  send(net, [call(owner, "RemoveSupplier", [addr])], "imprest: remove supplier", GAS.RemoveSupplier);

/** Issue a card in one signature: the chain session and the realm entry, together. */
export function issueCard(
  net: NetKey,
  o: { owner: string; cardAddr: string; cardPub33: Uint8Array; label: string; dailyUgnot: number; days: number },
) {
  const expires = Math.floor(Date.now() / 1000) + o.days * 86400;
  return send(
    net,
    [
      {
        type: "/auth.m_create_session",
        value: {
          creator: o.owner,
          session_key: sessionKey(o.cardPub33),
          expires_at: String(expires),
          allow_paths: [`vm/exec:${realmPath()}`],
          spend_limit: `${o.dailyUgnot}ugnot`,
          spend_period: "86400",
        },
      },
      call(o.owner, "RegisterCard", [o.cardAddr, o.label]),
    ],
    "imprest: issue card",
    GAS.RegisterCard + 2_000_000,
  );
}

/**
 * Set up a whole demo book in one signature: open the book, list a supplier,
 * then create the public card's session and register it. Used once by the
 * site's own operator so the public card on the break page has a book.
 */
export function setUpDemo(
  net: NetKey,
  o: {
    owner: string;
    bookName: string;
    /** false when the book is already open */
    openBook: boolean;
    /** false when the supplier is already listed */
    listSupplier: boolean;
    supplier: { addr: string; name: string; capUgnot: number };
    card: { addr: string; pub33: Uint8Array; label: string; dailyUgnot: number; days: number };
  },
) {
  const expires = Math.floor(Date.now() / 1000) + o.card.days * 86400;
  return send(
    net,
    [
      ...(o.openBook ? [call(o.owner, "OpenBook", [o.bookName])] : []),
      ...(o.listSupplier ? [call(o.owner, "AddSupplier", [o.supplier.addr, o.supplier.name, String(o.supplier.capUgnot)])] : []),
      {
        type: "/auth.m_create_session",
        value: {
          creator: o.owner,
          session_key: sessionKey(o.card.pub33),
          expires_at: String(expires),
          allow_paths: [`vm/exec:${realmPath()}`],
          spend_limit: `${o.card.dailyUgnot}ugnot`,
          spend_period: "86400",
        },
      },
      call(o.owner, "RegisterCard", [o.card.addr, o.card.label]),
    ],
    "imprest: set up the demo book",
    GAS.OpenBook + GAS.AddSupplier + GAS.RegisterCard + 2_000_000,
  );
}

/** Retire a card: end the chain session and mark it retired in the book. */
export function retireCard(net: NetKey, owner: string, cardAddr: string, cardPub33: Uint8Array | null) {
  const msgs: Msg[] = [];
  if (cardPub33) msgs.push({ type: "/auth.m_revoke_session", value: { creator: owner, session_key: sessionKey(cardPub33) } });
  msgs.push(call(owner, "RetireCard", [cardAddr]));
  return send(net, msgs, "imprest: retire card", GAS.RetireCard + 2_000_000);
}

export const approve = (net: NetKey, owner: string, id: number, amount: number, list: boolean, capUgnot: number) =>
  send(net, [call(owner, "Approve", [String(id), String(list), String(capUgnot)], amount)], "imprest: approve request", GAS.Approve);

export const decline = (net: NetKey, owner: string, id: number) =>
  send(net, [call(owner, "Decline", [String(id)])], "imprest: decline request", GAS.Decline);

/** Deploy the realm under the connected account's own namespace. */
export function deployRealm(net: NetKey, creator: string, files: { name: string; body: string }[]) {
  const path = `gno.land/r/${creator}/imprest`;
  const fixed = files.map((f) =>
    f.name === "gnomod.toml" ? { ...f, body: f.body.replace(/^module = ".*"$/m, `module = "${path}"`) } : f,
  );
  return send(
    net,
    [
      {
        type: "/vm.m_addpkg",
        value: { creator, send: "", max_deposit: "", package: { name: "imprest", path, files: fixed } },
      },
    ],
    "imprest: deploy",
    GAS.addpkg,
  );
}
