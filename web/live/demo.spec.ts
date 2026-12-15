import { test, expect, type Page } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";

// The public card. Its key is published on the break page by design, so
// this run reads the book and the key from that page, like any visitor.
let OWNER = "";
let KEY = "";
const PAYMENTS = Number(process.env.PAYMENTS ?? 6);

type Tx = { what: string; hash: string; height: number; ok: boolean; log: string };
const txs: Tx[] = [];
let label = "";

function hex(b64: string): string {
  return Buffer.from(b64, "base64").toString("hex").toUpperCase();
}

function watch(page: Page) {
  page.on("response", async (r) => {
    const body = r.request().postData() ?? "";
    if (!body.includes("broadcast_tx_commit")) return;
    try {
      const j = (await r.json()) as { result?: { hash?: string; height?: string; check_tx?: { ResponseBase?: { Error?: unknown; Log?: string } }; deliver_tx?: { ResponseBase?: { Error?: unknown; Log?: string } } } };
      const res = j.result ?? {};
      const bad = res.check_tx?.ResponseBase?.Error ? res.check_tx.ResponseBase : res.deliver_tx?.ResponseBase?.Error ? res.deliver_tx.ResponseBase : null;
      txs.push({ what: label, hash: hex(res.hash ?? ""), height: Number(res.height ?? 0), ok: !bad, log: (bad?.Log ?? "").slice(0, 300) });
    } catch {
      /* a non-JSON answer is a network failure; the page shows it */
    }
  });
}

function save(extra: Record<string, unknown> = {}) {
  mkdirSync("live/out", { recursive: true });
  writeFileSync("live/out/demo-log.json", JSON.stringify({ at: new Date().toISOString(), owner: OWNER, txs, ...extra }, null, 2));
}

const BUYS = [
  ["0.05", "3 baskets of tatashe"],
  ["0.04", "2 kg of scotch bonnet"],
  ["0.06", "a bag of onions"],
  ["0.03", "tomatoes for the stew"],
  ["0.05", "palm oil, 2 litres"],
  ["0.04", "ugu and scent leaves"],
  ["0.05", "crayfish, small tin"],
  ["0.03", "garden eggs"],
];

test("public card: real payments, then seven tries to break it", async ({ page }) => {
  await page.goto("/break");
  const field = (name: string) => page.locator("dt", { hasText: new RegExp(`^${name}$`) }).locator("xpath=following-sibling::dd[1]");
  await expect(field("private key")).toHaveText(/^[0-9a-f]{64}$/i, { timeout: 60_000 });
  OWNER = ((await field("book").textContent()) ?? "").trim();
  KEY = ((await field("private key").textContent()) ?? "").trim();
  expect(OWNER, "book").toMatch(/^g1[0-9a-z]{38}$/);
  watch(page);

  // Put the public card key where the card page keeps its key, so this
  // browser is the phone that holds the card.
  await page.evaluate(
    async ({ slot, keyHex }) => {
      const priv = Uint8Array.from(keyHex.match(/../g)!.map((h) => parseInt(h, 16)));
      await new Promise<void>((resolve, reject) => {
        const r = indexedDB.open("imprest", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("cards");
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const t = r.result.transaction("cards", "readwrite");
          t.objectStore("cards").put(priv, slot);
          t.oncomplete = () => resolve();
          t.onerror = () => reject(t.error);
        };
      });
    },
    { slot: `onyx:${OWNER}`, keyHex: KEY },
  );
  await page.waitForTimeout(1500);

  // Pay the listed supplier from the card.
  // Wait for the owner to issue the card, if that has not happened yet.
  const pay = page.locator("button[data-pay]");
  const waitUntil = Date.now() + Number(process.env.WAIT_MIN ?? 30) * 60_000;
  for (;;) {
    await page.goto(`/card/${OWNER}`);
    // isVisible does not wait, so wait for the card to load before deciding
    if (await pay.waitFor({ state: "visible", timeout: 30_000 }).then(() => true, () => false)) break;
    if (Date.now() > waitUntil) throw new Error("the card is not issued yet");
    await page.waitForTimeout(20_000);
  }
  const status = page.locator('[role="status"][aria-live]');
  for (let i = 0; i < PAYMENTS; i++) {
    const [amount, purpose] = BUYS[i % BUYS.length];
    label = `pay ${amount} GNOT: ${purpose}`;
    const before = txs.length;
    await page.getByPlaceholder("0.00").fill(amount);
    const select = page.locator("select").first();
    const first = await select.locator("option").nth(1).getAttribute("value");
    await select.selectOption(first ?? "");
    await page.getByPlaceholder("2 baskets of tatashe").fill(purpose);
    await expect(pay).toBeEnabled();
    await pay.click();
    // the page answers in its status line: paid, refused, or a network error
    await expect(pay).toHaveAttribute("aria-busy", "true", { timeout: 10_000 }).catch(() => {});
    await expect(pay).toHaveAttribute("aria-busy", "false", { timeout: 150_000 });
    await expect(status).toBeVisible({ timeout: 10_000 });
    const said = ((await status.textContent()) ?? "").trim();
    console.log(`#${i + 1} ${label} -> ${said}`, JSON.stringify(txs.slice(before)));
    await page.screenshot({ path: `live/out/pay-${i + 1}.png` });
    save();
    if (!/^Paid /.test(said)) {
      // a refusal here means something is wrong with the setup; stop and keep the evidence
      throw new Error(`payment ${i + 1} was not made: ${said}`);
    }
    await page.waitForTimeout(2500);
  }

  // Then try to break it, in public.
  await page.goto("/break");
  const tries = page.getByRole("button", { name: "Try it" });
  await expect(tries.first()).toBeEnabled({ timeout: 90_000 });
  const items = page.locator("li").filter({ has: tries });
  const n = await items.count();
  for (let i = 0; i < n; i++) {
    const item = items.nth(i);
    const title = ((await item.locator("p").first().textContent()) ?? `try ${i + 1}`).trim();
    const btn = item.getByRole("button", { name: "Try it" });
    label = `break: ${title}`;
    const before = txs.length;
    await btn.click();
    await expect(btn).toHaveAttribute("aria-busy", "true", { timeout: 10_000 }).catch(() => {});
    await expect(btn).toHaveAttribute("aria-busy", "false", { timeout: 150_000 });
    if (txs.length === before) txs.push({ what: label, hash: "", height: 0, ok: false, log: "refused before it reached a block" });
    console.log(label, JSON.stringify(txs.slice(before)));
    save();
    await page.waitForTimeout(2000);
  }
  const log = await page.evaluate(() => localStorage.getItem("imprest:break") ?? "[]");

  // A seller who is not on the list: the card cannot pay, so it asks the owner.
  {
    label = "ask the owner: unlisted seller";
    const before = txs.length;
    await page.goto(`/card/${OWNER}`);
    await expect(pay).toBeVisible();
    await page.getByPlaceholder("0.00").fill("0.2");
    await page.locator("select").first().selectOption("__other__");
    await page.getByPlaceholder("g1…").fill(OWNER);
    await page.getByPlaceholder("Gas refill, Oshodi").fill("Gas refill, Oshodi");
    await page.getByPlaceholder("2 baskets of tatashe").fill("cooking gas, 12.5 kg refill");
    await expect(pay).toHaveText(/Ask the owner/);
    await pay.click();
    await expect(pay).toHaveAttribute("aria-busy", "true", { timeout: 10_000 }).catch(() => {});
    await expect(pay).toHaveAttribute("aria-busy", "false", { timeout: 150_000 });
    const said = ((await status.textContent()) ?? "").trim();
    console.log(`${label} -> ${said}`, JSON.stringify(txs.slice(before)));
    await page.screenshot({ path: "live/out/ask.png" });
    save();
    await page.waitForTimeout(2500);
  }


  save({ breakLog: JSON.parse(log) });
  console.log(JSON.stringify(txs, null, 2));
});
