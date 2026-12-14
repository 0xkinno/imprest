import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { OWNER, mockAdena, mockChain } from "./mock-chain";

// Every page on every device: no sideways scroll, the nav is on screen, and
// nothing is written to the console as an error. The final screenshots of the
// normal-motion run go to docs/img/devices for review (not committed).

const DEVICE_SHOTS = path.join(process.cwd(), "..", "docs", "img", "devices");

const ROUTES = [
  { name: "landing", url: "/" },
  { name: "book", url: "/book" },
  { name: "card", url: `/card/${OWNER}?net=onyx` },
  { name: "break", url: "/break" },
  { name: "explore", url: "/explore" },
  { name: "deploy", url: "/deploy" },
];

function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

async function noOverflow(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw, "page is wider than the screen").toBeLessThanOrEqual(cw);
}

for (const mode of ["no-preference", "reduce"] as const) {
  test.describe(`motion ${mode}`, () => {
    test.use({ reducedMotion: mode });

    for (const r of ROUTES) {
      test(`${r.name}: fits, nav visible, no console errors`, async ({ page }, info) => {
        const errors = watchConsole(page);
        await mockChain(page);
        await mockAdena(page);
        await page.goto(r.url);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState("networkidle");
        await expect(page.getByRole("link", { name: "Home" })).toBeVisible();
        await noOverflow(page);
        expect(errors, errors.join("\n")).toEqual([]);
        if (mode === "no-preference") {
          fs.mkdirSync(DEVICE_SHOTS, { recursive: true });
          await page.screenshot({ path: path.join(DEVICE_SHOTS, `${info.project.name}-${r.name}.png`) });
        }
      });
    }

    test("card: the pay button sits in the thumb zone on phones", async ({ page }, info) => {
      test.skip(!/iphone|pixel/.test(info.project.name), "phones only");
      await mockChain(page);
      await page.goto(`/card/${OWNER}?net=onyx`);
      const pay = page.locator("[data-pay]");
      await expect(pay).toBeVisible();
      const box = (await pay.boundingBox())!;
      const vh = page.viewportSize()!.height;
      expect(box.y, "pay button top").toBeGreaterThan(vh * 0.6);
      expect(box.y + box.height).toBeLessThanOrEqual(vh);
    });

    test("card: a new phone shows its card code until the owner issues it", async ({ page }) => {
      await mockChain(page, { sessions: false });
      await page.goto(`/card/${OWNER}?net=onyx`);
      await expect(page.getByText("Show this to")).toBeVisible();
      await expect(page.getByText(/^0[23][0-9a-f]{64}$/)).toBeVisible();
    });
  });
}

test("book: issuing a card signs the session and the register call together", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1366", "one device is enough");
  await mockChain(page);
  await mockAdena(page);
  await page.goto("/book");
  await page.getByRole("button", { name: "Connect Adena" }).click();
  await expect(page.getByRole("heading", { name: "Ngozi's Kitchen" })).toBeVisible();
  const code = "02" + "8b".repeat(32);
  await page.getByLabel("Card code from the phone").fill(code);
  await page.getByLabel("Card name").fill("Kemi, weekend runs");
  await page.getByLabel("Daily float (GNOT)").fill("5");
  await page.getByLabel("Works for (days)").fill("30");
  await page.getByRole("button", { name: "Issue card in one signature" }).click();
  await expect(page.getByText("Issue the card: done.")).toBeVisible();

  const sent = (await page.evaluate(() => (window as unknown as { __sent: unknown[][] }).__sent)) as {
    type: string;
    value: Record<string, unknown>;
  }[][];
  const msgs = sent.at(-1)!;
  expect(msgs.map((m) => m.type)).toEqual(["/auth.m_create_session", "/vm.m_call"]);
  const s = msgs[0].value;
  expect(s.creator).toBe(OWNER);
  expect(s.allow_paths).toEqual([`vm/exec:gno.land/r/${OWNER}/imprest`]);
  expect(s.spend_limit).toBe("5000000ugnot");
  expect(s.spend_period).toBe("86400");
  expect((s.session_key as { type_url: string }).type_url).toBe("/tm.PubKeySecp256k1");
  const c = msgs[1].value;
  expect(c.func).toBe("RegisterCard");
  expect((c.args as string[])[1]).toBe("Kemi, weekend runs");
  expect((c.args as string[])[0]).toMatch(/^g1[0-9a-z]{38}$/);
});
