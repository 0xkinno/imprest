// A thin pass-through to the Gno node, for browsers that refuse a direct
// cross-origin call. It forwards only the read and broadcast methods the app
// uses, holds no key and stores nothing.

import { NETS, type NetKey } from "@/lib/config";

export const runtime = "edge";

const ALLOWED = new Set(["abci_query", "status", "broadcast_tx_commit", "broadcast_tx_sync", "tx"]);

export async function POST(req: Request, ctx: { params: Promise<{ net: string }> }) {
  const { net } = await ctx.params;
  if (net !== "onyx" && net !== "mainnet") return new Response("unknown network", { status: 404 });
  const text = await req.text();
  if (text.length > 600_000) return new Response("too large", { status: 413 });
  let method = "";
  try {
    method = String((JSON.parse(text) as { method?: unknown }).method ?? "");
  } catch {
    return new Response("bad request", { status: 400 });
  }
  if (!ALLOWED.has(method)) return new Response("method not allowed", { status: 403 });
  const upstream = await fetch(NETS[net as NetKey].rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: text,
    cache: "no-store",
  });
  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
