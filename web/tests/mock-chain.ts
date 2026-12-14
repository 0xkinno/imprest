import type { Page, Route } from "@playwright/test";

// A small stand-in for the Gno RPC, so the pages can be tested with no
// network. It answers abci_query for the paths the app reads and records
// every broadcast.

export const OWNER = "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5";
const SUPPLIER = "g1us8428u2a5satrlxzagqqa5m6vmuze025anjlj";

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const goString = (json: unknown) => `(${JSON.stringify(JSON.stringify(json))} string)`;

const book = {
  owner: OWNER,
  name: "Ngozi's Kitchen",
  opened: 1200,
  paid: 3_150_000,
  payments: 3,
  open_requests: 1,
  suppliers: [{ addr: SUPPLIER, name: "Mama Bisi, peppers", cap: 2_000_000, paid: 3_150_000, count: 3 }],
  cards: [{ addr: "g1tp7fhly84qm6q4hhzmp0nh5frtdugmys0klk3d", label: "Tunde, market runs", retired: false, paid: 3_150_000, count: 3, issued: 1210 }],
};
const payments = [
  { seq: 1, day: "2026-12-15", card: book.cards[0].addr, supplier: SUPPLIER, amount: 1_250_000, purpose: "2 baskets of tatashe", receipt: "", height: 1300, via_owner: false, request: 0 },
  { seq: 2, day: "2026-12-15", card: book.cards[0].addr, supplier: SUPPLIER, amount: 900_000, purpose: "onions and scotch bonnet", receipt: "a".repeat(64), height: 1310, via_owner: false, request: 0 },
  { seq: 3, day: "2026-12-15", card: book.cards[0].addr, supplier: SUPPLIER, amount: 1_000_000, purpose: "palm oil, 5 litres", receipt: "", height: 1320, via_owner: false, request: 0 },
];
const requests = [
  { id: 1, card: book.cards[0].addr, supplier: "g1tp7fhly84qm6q4hhzmp0nh5frtdugmys0klk3d", name: "Gas refill, Oshodi", amount: 2_500_000, purpose: "12.5kg gas cylinder", status: "open", height: 1330, closed: 0 },
];

function qeval(expr: string): unknown {
  if (expr.startsWith("TotalsJSON")) return { books: 3, cards: 5, payments: 41, paid: 61_400_000 };
  if (expr.startsWith("BookJSON")) return book;
  if (expr.startsWith("SupplierListJSON")) return book.suppliers;
  if (expr.startsWith("DaySheetJSON")) return payments;
  if (expr.startsWith("RequestsJSON")) return requests;
  if (expr.startsWith("CardJSON")) {
    const card = expr.match(/,"(g1[a-z0-9]+)"\)/)?.[1] ?? book.cards[0].addr;
    return { book: book.name, owner: OWNER, card: { ...book.cards[0], addr: card }, recent: payments, requests };
  }
  return null;
}

function session(card: string) {
  const now = Math.floor(Date.now() / 1000);
  return {
    BaseSessionAccount: {
      BaseAccount: { address: card, account_number: "4217", sequence: "3" },
      spend_limit: "5000000ugnot",
      spend_used: "3400000ugnot",
      spend_reset: now - 3600,
      spend_period: 86400,
      expires_at: now + 20 * 86400,
    },
    allow_paths: [`vm/exec:gno.land/r/${OWNER}/imprest`],
  };
}

export type ChainLog = { broadcasts: number };

export type Refusal = { type: string; log: string };

export async function mockChain(page: Page, opts: { sessions?: boolean; refuse?: Refusal } = {}): Promise<ChainLog> {
  const log: ChainLog = { broadcasts: 0 };
  const handler = async (route: Route) => {
    const req = route.request();
    if (req.method() !== "POST") return route.fulfill({ status: 204 });
    const body = JSON.parse(req.postData() ?? "{}") as { id?: number; method: string; params: { path?: string; data?: string } };
    let result: unknown = {};
    if (body.method === "abci_query") {
      const path = body.params.path ?? "";
      const data = Buffer.from(body.params.data ?? "", "base64").toString("utf8");
      let out: string | null = null;
      if (path === "vm/qeval") {
        const expr = data.slice(data.indexOf(".", data.indexOf("/imprest")) + 1);
        const v = qeval(expr);
        out = v === null ? null : goString(v);
      } else if (path.startsWith("auth/accounts/") && path.includes("/session/")) {
        out = opts.sessions === false ? "null" : JSON.stringify(session(path.split("/").pop()!));
      } else if (path === "auth/gasprice") {
        out = JSON.stringify({ gas: 1000, price: "1ugnot" });
      }
      result = { response: { ResponseBase: { Data: out === null ? null : b64(out), Error: null, Log: "" }, Height: "1342" } };
    } else if (body.method.startsWith("broadcast_tx")) {
      log.broadcasts++;
      result = opts.refuse
        ? { check_tx: { ResponseBase: { Error: { "@type": opts.refuse.type }, Log: opts.refuse.log } }, deliver_tx: { ResponseBase: {} }, hash: "q1Ffakehash==", height: "0" }
        : { check_tx: { ResponseBase: {} }, deliver_tx: { ResponseBase: {}, GasUsed: "3100000" }, hash: "q1Ffakehash==", height: "1343" };
    } else if (body.method === "status") {
      result = { sync_info: { latest_block_height: "1342" } };
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ jsonrpc: "2.0", id: body.id ?? 1, result }) });
  };
  await page.route(/rpc\.(onyx\.testnets\.)?gno\.land/, handler);
  await page.route(/\/api\/rpc\//, handler);
  return log;
}

/** A stand-in for the Adena extension that records what the page asks it to sign. */
export async function mockAdena(page: Page) {
  await page.addInitScript((owner: string) => {
    const w = window as unknown as { adena: unknown; __sent: unknown[] };
    w.__sent = [];
    const ok = (data: unknown) => Promise.resolve({ code: 0, status: "success", type: "SUCCESS", message: "", data });
    w.adena = {
      AddEstablish: () => ok(null),
      GetAccount: () => ok({ address: owner, chainId: "onyx-1", coins: "9000000ugnot", accountNumber: "4217", sequence: "1" }),
      SwitchNetwork: () => ok(null),
      AddNetwork: () => ok(null),
      DoContract: (tx: { messages: unknown[] }) => {
        w.__sent.push(tx.messages);
        return ok({ hash: "q1Ffakehash==", height: 1344 });
      },
    };
  }, OWNER);
}
