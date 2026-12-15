import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { OWNER, mockAdena, mockChain } from "./mock-chain";

// The README's banner and its four screens. Every image is 1920 by 1080, so
// the banner and the 2x2 grid of screens line up at the same size. Runs only
// when SHOTS=1, so the normal test run stays fast.

const IMG = path.join(process.cwd(), "..", "docs", "img");
const SIZE = { width: 1920, height: 1080 };

test.skip(!process.env.SHOTS, "set SHOTS=1 to retake the README images");
test.use({ reducedMotion: "reduce", viewport: SIZE });

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
}

const only1920 = (name: string) => test.skip(name !== "desktop-1920", "desktop-1920 only");

test("banner", async ({ page }, info) => {
  only1920(info.project.name);
  await mockChain(page);
  await page.goto("/");
  await expect(page.locator('[data-hero-stage][data-ready="true"]')).toBeVisible({ timeout: 20_000 });
  await settle(page);
  await page.screenshot({ path: path.join(IMG, "banner.png") });
});

test("screen 1: the owner's book", async ({ page }, info) => {
  only1920(info.project.name);
  await mockChain(page);
  await mockAdena(page);
  await page.goto("/book");
  await page.getByRole("button", { name: "Connect Adena" }).click();
  await expect(page.getByRole("heading", { name: "Ngozi's Kitchen" })).toBeVisible();
  await settle(page);
  await page.screenshot({ path: path.join(IMG, "screen-book.png") });
});

test("screen 2: the staff card on a phone", async ({ page, browser }, info) => {
  only1920(info.project.name);
  // Take the card at phone size, then set it in a 1920 by 1080 frame so it
  // sits in the grid at the same size as the other three.
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    baseURL: info.project.use.baseURL,
  });
  const p = await phone.newPage();
  await mockChain(p);
  await p.goto(`/card/${OWNER}?net=onyx`);
  await expect(p.locator("[data-pay]")).toBeVisible();
  await settle(p);
  const shot = (await p.screenshot()).toString("base64");
  await phone.close();

  await page.goto("/");
  await settle(page);
  await page.evaluate((src) => {
    const css = getComputedStyle(document.documentElement);
    const v = (n: string) => css.getPropertyValue(n).trim();
    document.body.innerHTML = `
      <div style="position:fixed;inset:0;display:grid;grid-template-columns:1.05fr 1fr;align-items:center;gap:72px;padding:0 140px;
        background:radial-gradient(900px 600px at 78% 30%, ${v("--color-brass-wash")} 0%, transparent 70%), ${v("--color-paper")};
        font-family:var(--font-plex-sans);color:${v("--color-ink")}">
        <div>
          <div style="font-family:var(--font-plex-mono);font-size:18px;letter-spacing:.18em;text-transform:uppercase;color:${v("--color-brass-ink")};border-top:2px solid ${v("--color-ink")};padding-top:18px;display:inline-block">The staff card</div>
          <h2 style="font-family:var(--font-fraunces);font-weight:500;font-size:92px;line-height:1.02;letter-spacing:-.02em;margin:28px 0 0">
            One tap pays.<br/><em style="color:${v("--color-navy-600")}">The chain counts.</em></h2>
          <p style="font-size:26px;line-height:1.5;color:${v("--color-ink-soft")};max-width:620px;margin:32px 0 0">
            Tunde opens the card on his phone at the market, picks a supplier on the list and pays. The float left for today updates as he goes.</p>
        </div>
        <div style="display:flex;justify-content:center">
          <div style="width:430px;padding:16px;border-radius:64px;background:linear-gradient(160deg,#1d2945,#0b1222);box-shadow:0 60px 120px -40px rgba(14,26,49,.55),0 0 0 2px rgba(185,138,46,.5)">
            <img src="data:image/png;base64,${src}" style="display:block;width:100%;border-radius:50px"/>
          </div>
        </div>
      </div>`;
  }, shot);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(IMG, "screen-card.png") });
});

test("screen 3: a refusal on the break page", async ({ page }, info) => {
  only1920(info.project.name);
  await mockChain(page, { refuse: { type: "/std.SessionLimitError", log: "session spend limit exceeded" } });
  await page.goto("/break");
  await settle(page);
  const row = page.getByRole("listitem").filter({ hasText: "Spend more than today's float" });
  await row.getByRole("button", { name: "Try it" }).click();
  await expect(page.getByText("Today's float is used up").first()).toBeVisible();
  await settle(page);
  await page.getByText("Today's float is used up").first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 260));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(IMG, "screen-break.png") });
});

test("screen 4: every book on the chain", async ({ page }, info) => {
  only1920(info.project.name);
  await mockChain(page);
  await page.goto("/explore");
  await settle(page);
  await page.screenshot({ path: path.join(IMG, "screen-explore.png") });
});

test("logo", async ({ page }, info) => {
  only1920(info.project.name);
  const svg = fs.readFileSync(path.join(IMG, "logo.svg"), "utf8");
  await page.setViewportSize({ width: 512, height: 512 });
  await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
  await page.locator("svg").screenshot({ path: path.join(IMG, "logo.png"), omitBackground: true });
});
