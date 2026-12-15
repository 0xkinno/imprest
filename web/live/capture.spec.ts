import { test, expect, chromium, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

// Records what the app and gnoweb read from the live Onyx chain while a
// visitor walks the site, so the same session can be replayed offline:
// every JSON-RPC call with its answer, and the gnoweb pages as a HAR file.
// The only writes are the break page's seven tries, made with the public
// card exactly as a visitor would make them.

const BASE = process.env.BASE_URL ?? "https://imprest-lyart.vercel.app";
const GNOWEB = "https://onyx.testnets.gno.land";

type Call = { at: number; url: string; method: string; params: unknown; status: number; body: string };

test("capture the chain reads of a full visit", async () => {
  test.setTimeout(25 * 60_000);
  mkdirSync("live/out", { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordHar: { path: "live/out/gnoweb.har", urlFilter: /testnets\.gno\.land/, content: "embed" },
  });
  const calls: Call[] = [];
  const t0 = Date.now();
  context.on("response", async (r) => {
    const req = r.request();
    if (req.method() !== "POST") return;
    const url = req.url();
    if (!/rpc/.test(url)) return;
    try {
      const sent = JSON.parse(req.postData() ?? "{}") as { method?: string; params?: unknown };
      calls.push({ at: Date.now() - t0, url, method: sent.method ?? "", params: sent.params ?? {}, status: r.status(), body: await r.text() });
    } catch {
      /* a request that never answered is left out */
    }
  });

  const page = await context.newPage();
  await page.goto(`${BASE}/break`);
  const field = (name: string) => page.locator("dt", { hasText: new RegExp(`^${name}$`) }).locator("xpath=following-sibling::dd[1]");
  await expect(field("private key")).toHaveText(/^[0-9a-f]{64}$/i, { timeout: 60_000 });
  const owner = ((await field("book").textContent()) ?? "").trim();
  const key = ((await field("private key").textContent()) ?? "").trim();

  // A read-only stand-in for Adena that reports the book owner's address,
  // so the owner pages show the live book. It refuses every signature.
  await context.addInitScript((addr: string) => {
    const ok = (data?: unknown) => Promise.resolve({ status: "success", data });
    (window as unknown as { adena: unknown }).adena = {
      AddEstablish: () => ok(),
      GetAccount: () => ok({ address: addr, chainId: "onyx-1", coins: "" }),
      GetNetwork: () => ok({ chainId: "onyx-1" }),
      AddNetwork: () => ok(),
      SwitchNetwork: () => ok(),
      DoContract: () => Promise.resolve({ status: "failure", type: "TRANSACTION_REJECTED", message: "read only" }),
      On: () => {},
    };
  }, owner);

  const settle = async (p: Page, ms = 6000) => {
    await p.waitForLoadState("networkidle").catch(() => {});
    await p.waitForTimeout(ms);
  };

  for (const path of ["/", "/book", "/explore", "/deploy"]) {
    await page.goto(`${BASE}${path}`);
    await settle(page);
  }

  // The phone that holds the public card.
  await page.goto(`${BASE}/break`);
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
    { slot: `onyx:${owner}`, keyHex: key },
  );
  await page.goto(`${BASE}/card/${owner}?net=onyx`);
  await settle(page, 9000);

  // The seven tries, as a visitor makes them.
  await page.goto(`${BASE}/break`);
  await settle(page);
  const tries = page.getByRole("button", { name: "Try it" });
  await expect(tries.first()).toBeEnabled({ timeout: 90_000 });
  const items = page.locator("li").filter({ has: tries });
  const n = await items.count();
  for (let i = 0; i < n; i++) {
    const btn = items.nth(i).getByRole("button", { name: "Try it" });
    await btn.click();
    await expect(btn).toHaveAttribute("aria-busy", "true", { timeout: 10_000 }).catch(() => {});
    await expect(btn).toHaveAttribute("aria-busy", "false", { timeout: 150_000 });
    await page.waitForTimeout(1500);
  }
  await settle(page);

  const day = new Date().toISOString().slice(0, 10);
  const realm = `${GNOWEB}/r/${owner}/imprest`;
  for (const p of ["", ":rules", `:book/${owner}`, `:book/${owner}/day/${day}`, `:requests/${owner}`]) {
    await page.goto(realm + p);
    await settle(page, 2500);
  }

  await context.close();
  await browser.close();

  const out = { owner, day, at: new Date(t0).toISOString(), calls, har: JSON.parse(readFileSync("live/out/gnoweb.har", "utf8")) };
  writeFileSync("live/out/capture.json", JSON.stringify(out));
  // Printed as well, so the capture can be read from the job log alone.
  const z = gzipSync(JSON.stringify(out)).toString("base64");
  console.log(`CAPTURE-BEGIN ${z.length}`);
  for (let i = 0; i < z.length; i += 8000) console.log(z.slice(i, i + 8000));
  console.log("CAPTURE-END");
});
