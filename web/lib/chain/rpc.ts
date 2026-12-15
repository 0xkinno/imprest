// Plain JSON-RPC to a Gno node. Reads try the node directly and fall back to
// the app's own pass-through route when the browser refuses a cross-origin
// call. Nothing is cached: every number on screen is read when it is shown.

import { NETS, type NetKey } from "@/lib/config";

type RpcResult = Record<string, unknown>;

const viaProxy = new Set<NetKey>();

async function post(url: string, method: string, params: Record<string, unknown>): Promise<RpcResult> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`node answered ${res.status}`);
  const body = (await res.json()) as { result?: RpcResult; error?: { message?: string; data?: string } };
  if (body.error) throw new Error(body.error.data || body.error.message || "node error");
  return body.result ?? {};
}

export async function rpc(net: NetKey, method: string, params: Record<string, unknown> = {}): Promise<RpcResult> {
  const direct = NETS[net].rpc;
  const proxy = typeof window === "undefined" ? direct : `/api/rpc/${net}`;
  if (!viaProxy.has(net)) {
    try {
      return await post(direct, method, params);
    } catch (e) {
      // a TypeError is the browser refusing the request (CORS or network)
      if (!(e instanceof TypeError) || proxy === direct) throw e;
      viaProxy.add(net);
    }
  }
  return post(proxy, method, params);
}

export function b64(s: string | Uint8Array): string {
  const bytes = typeof s === "string" ? new TextEncoder().encode(s) : s;
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function unb64(s: string): string {
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export type AbciAnswer = { data: string; error: string | null; height: number };

export async function abciQuery(net: NetKey, path: string, data = ""): Promise<AbciAnswer> {
  const r = (await rpc(net, "abci_query", { path, data: b64(data), height: "0", prove: false })) as {
    response?: { ResponseBase?: { Data?: string | null; Error?: unknown; Log?: string }; Height?: string };
  };
  const base = r.response?.ResponseBase ?? {};
  const err = base.Error ? (base.Log || JSON.stringify(base.Error)) : null;
  return { data: base.Data ? unb64(base.Data) : "", error: err, height: Number(r.response?.Height ?? 0) };
}

/** Unquote the first Go string in a qeval answer such as ("..." string). */
export function unquoteGo(out: string): string {
  const m = out.match(/^\("((?:[^"\\]|\\.)*)" string\)/s);
  if (!m) throw new Error("unexpected answer from the realm");
  const json = m[1]
    .replace(/\\x([0-9a-fA-F]{2})/g, "\\u00$1")
    .replace(/\\a/g, "\\u0007")
    .replace(/\\v/g, "\\u000b")
    .replace(/\\'/g, "'");
  return JSON.parse(`"${json}"`) as string;
}

export async function qevalJSON<T>(net: NetKey, pkg: string, expr: string): Promise<{ value: T; height: number }> {
  const a = await abciQuery(net, "vm/qeval", `${pkg}.${expr}`);
  if (a.error) throw new Error(a.error);
  // A query at height 0 means "latest", and some nodes answer with 0 too.
  // Ask for the latest block so the page can say which block it read.
  const height = a.height > 0 ? a.height : await latestHeight(net).catch(() => 0);
  return { value: JSON.parse(unquoteGo(a.data)) as T, height };
}

export async function qrender(net: NetKey, pkg: string, path: string): Promise<string> {
  const a = await abciQuery(net, "vm/qrender", `${pkg}:${path}`);
  if (a.error) throw new Error(a.error);
  return a.data;
}

export type SessionInfo = {
  address: string;
  account_number: string;
  sequence: string;
  spend_limit: string;
  spend_used: string;
  spend_reset: number;
  spend_period: number;
  expires_at: number;
  allow_paths: string[];
};

function rec(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}

/** The chain's own session account: the card's float, use and end date. */
export async function getSession(net: NetKey, owner: string, card: string): Promise<SessionInfo | null> {
  const a = await abciQuery(net, `auth/accounts/${owner}/session/${card}`);
  if (a.error || !a.data.trim() || a.data.trim() === "null") return null;
  const raw = rec(JSON.parse(a.data));
  const base = rec(raw.BaseSessionAccount ?? raw.base_session_account ?? raw);
  const acc = rec(base.BaseAccount ?? base.base_account ?? base);
  const paths = (raw.allow_paths ?? base.allow_paths ?? acc.allow_paths) as unknown;
  return {
    address: String(acc.address ?? card),
    account_number: String(acc.account_number ?? "0"),
    sequence: String(acc.sequence ?? "0"),
    spend_limit: String(base.spend_limit ?? ""),
    spend_used: String(base.spend_used ?? ""),
    spend_reset: Number(base.spend_reset ?? 0),
    spend_period: Number(base.spend_period ?? 0),
    expires_at: Number(base.expires_at ?? 0),
    allow_paths: Array.isArray(paths) ? paths.map(String) : [],
  };
}

export async function getBalance(net: NetKey, addr: string): Promise<number> {
  const a = await abciQuery(net, `bank/balances/${addr}`);
  if (a.error) return 0;
  const m = a.data.match(/"?(\d+)ugnot/);
  return m ? Number(m[1]) : 0;
}

/** Gas price as ugnot per gas unit. */
export async function gasPrice(net: NetKey): Promise<number> {
  try {
    const a = await abciQuery(net, "auth/gasprice");
    const gp = JSON.parse(a.data) as { gas?: number | string; price?: string };
    const gas = Number(gp.gas ?? 0);
    const m = String(gp.price ?? "").match(/^(\d+)ugnot$/);
    if (gas > 0 && m) return Number(m[1]) / gas;
  } catch {
    /* fall through to the default */
  }
  return 0.001;
}

export async function latestHeight(net: NetKey): Promise<number> {
  const s = (await rpc(net, "status")) as { sync_info?: { latest_block_height?: string } };
  return Number(s.sync_info?.latest_block_height ?? 0);
}

export type Broadcast = {
  hash: string;
  height: number;
  ok: boolean;
  errorType: string | null;
  log: string;
  gasUsed: number;
};

type ResBase = { Error?: unknown; Log?: string };

function errType(e: unknown): string | null {
  if (!e) return null;
  if (typeof e === "object" && e && "@type" in e) return String((e as Record<string, unknown>)["@type"]);
  if (typeof e === "string") return e;
  return "error";
}

export async function broadcastCommit(net: NetKey, txBytes: Uint8Array): Promise<Broadcast> {
  const r = (await rpc(net, "broadcast_tx_commit", { tx: b64(txBytes) })) as {
    check_tx?: { ResponseBase?: ResBase };
    deliver_tx?: { ResponseBase?: ResBase; GasUsed?: string };
    hash?: string;
    height?: string;
  };
  const check = r.check_tx?.ResponseBase ?? {};
  const deliver = r.deliver_tx?.ResponseBase ?? {};
  const failed = check.Error ? check : deliver.Error ? deliver : null;
  const hashB64 = r.hash ?? "";
  return {
    hash: hashB64,
    height: Number(r.height ?? 0),
    ok: !failed,
    errorType: failed ? errType(failed.Error) : null,
    log: failed?.Log ?? "",
    gasUsed: Number(r.deliver_tx?.GasUsed ?? 0),
  };
}
