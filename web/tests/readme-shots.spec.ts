import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { OWNER, mockAdena, mockChain } from "./mock-chain";

// The README's banner and its four screens, taken from the real pages at a
// fixed size. Runs only when SHOTS=1, so the normal test run stays fast.

const IMG = path.join(process.cwd(), "..", "docs", "img");

test.skip(!process.env.SHOTS, "set SHOTS=1 to retake the README images");
test.use({ reducedMotion: "reduce" });

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);
}

test("banner and landing", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1920", "desktop-1920 only");
  await mockChain(page);
  await page.goto("/");
  await settle(page);
  await page.screenshot({ path: path.join(IMG, "banner.png"), clip: { x: 0, y: 0, width: 1920, height: 900 } });
  await page.screenshot({ path: path.join(IMG, "screen-landing.png") });
});

test("owner sheet", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1366", "desktop-1366 only");
  await mockChain(page);
  await mockAdena(page);
  await page.goto("/book");
  await page.getByRole("button", { name: "Connect Adena" }).click();
  await expect(page.getByRole("heading", { name: "Ngozi's Kitchen" })).toBeVisible();
  await settle(page);
  await page.screenshot({ path: path.join(IMG, "screen-book.png") });
});

test("staff card on a phone", async ({ page }, info) => {
  test.skip(info.project.name !== "iphone-15", "iphone-15 only");
  await mockChain(page);
  await page.goto(`/card/${OWNER}?net=onyx`);
  await expect(page.locator("[data-pay]")).toBeVisible();
  await settle(page);
  await page.screenshot({ path: path.join(IMG, "screen-card.png") });
});

test("a refusal on the break page", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1366", "desktop-1366 only");
  await mockChain(page, { refuse: { type: "/std.SessionLimitError", log: "session spend limit exceeded" } });
  await page.goto("/break");
  await settle(page);
  const row = page.getByRole("listitem").filter({ hasText: "Spend more than today's float" });
  await row.getByRole("button", { name: "Try it" }).click();
  await expect(page.getByText("Today's float is used up").first()).toBeVisible();
  await settle(page);
  await page.getByText("Today's float is used up").first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 220));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(IMG, "screen-break.png") });
});

test("logo", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1366", "desktop-1366 only");
  const svg = fs.readFileSync(path.join(IMG, "logo.svg"), "utf8");
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
  await page.locator("svg").screenshot({ path: path.join(IMG, "logo.png"), omitBackground: true });
});
