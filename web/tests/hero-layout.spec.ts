import { expect, test, type Page, type TestInfo } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// Layout guard for the hero and the page as a whole, run on every project in
// playwright.config.ts (iPhone 15, Pixel 7, iPad Mini, 1366x768, 1920x1080)
// and in both motion modes.
//
// Asserts:
// 1. No horizontal overflow: the document is never wider than the viewport.
// 2. The hero headline never overlaps the hero SVG: not the stage box, and
//    not any transformed layer box. The headline is measured line by line
//    (Range client rects), so a word that spills out of the h1 box counts.
//    Checked at rest, with the pointer in each corner of the stage (fine
//    pointers only), and part-way through the hero's scroll.
// 3. The headline starts below the floating capsule nav at the top of page.
// Saves a full-page and a first-screen screenshot per project and mode.

type Rect = { x: number; y: number; width: number; height: number };

const SHOTS_DIR = path.join(process.cwd(), "screenshots");

function overlapArea(a: Rect, b: Rect) {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

async function waitForHero(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.locator('[data-hero-stage][data-ready="true"]').waitFor({ state: "attached" });
}

async function settle(page: Page, ms = 600) {
  // springs settle within ~0.6s; two frames on top for layout
  await page.waitForTimeout(ms);
  await page.evaluate(
    () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
  );
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const vw = page.viewportSize()!.width;
  const report = await page.evaluate((viewportWidth) => {
    const doc = document.documentElement;
    const offenders: string[] = [];
    for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > viewportWidth + 1 || r.left < -1) {
        // skip anything clipped by an ancestor that hides overflow
        let p = el.parentElement;
        let clipped = false;
        while (p && p !== document.body) {
          const ox = getComputedStyle(p).overflowX;
          if (ox === "hidden" || ox === "clip") {
            clipped = true;
            break;
          }
          p = p.parentElement;
        }
        if (!clipped) {
          const id = el.id ? `#${el.id}` : "";
          const cls = typeof el.className === "string" ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}` : "";
          offenders.push(`${el.tagName.toLowerCase()}${id}${cls} [${Math.round(r.left)}..${Math.round(r.right)}]`);
        }
      }
      if (offenders.length >= 8) break;
    }
    return { scrollWidth: Math.max(doc.scrollWidth, document.body.scrollWidth), offenders };
  }, vw);

  expect(
    report.scrollWidth,
    `${label}: page is ${report.scrollWidth}px wide in a ${vw}px viewport. Offenders: ${report.offenders.join(", ") || "none found"}`,
  ).toBeLessThanOrEqual(vw);
}

async function assertHeroClear(page: Page, label: string, checkNav: boolean) {
  const m = await page.evaluate(() => {
    const toRect = (r: DOMRect) => ({ x: r.x, y: r.y, width: r.width, height: r.height });
    const h1 = document.querySelector<HTMLElement>("[data-hero-headline]");
    const stage = document.querySelector<HTMLElement>("[data-hero-stage]");
    const layers = Array.from(document.querySelectorAll<SVGElement>("[data-hero-layer]"));
    const nav = document.querySelector<HTMLElement>("[data-capsule-nav] > div");
    if (!h1 || !stage) return null;
    const range = document.createRange();
    range.selectNodeContents(h1);
    const lines = Array.from(range.getClientRects())
      .filter((r) => r.width > 0 && r.height > 0)
      .map(toRect);
    return {
      headline: toRect(h1.getBoundingClientRect()),
      lines,
      stage: toRect(stage.getBoundingClientRect()),
      layers: layers.map((l) => toRect(l.getBoundingClientRect())),
      nav: nav ? toRect(nav.getBoundingClientRect()) : null,
    };
  });

  expect(m, `${label}: hero markers missing`).not.toBeNull();
  if (!m) return;
  expect(m.layers.length, `${label}: no [data-hero-layer] found`).toBeGreaterThan(0);

  const textBoxes = [m.headline, ...m.lines];
  const svgBoxes = [{ name: "stage", r: m.stage }, ...m.layers.map((r, i) => ({ name: `layer ${i}`, r }))];

  for (const t of textBoxes) {
    for (const s of svgBoxes) {
      const a = overlapArea(t, s.r);
      expect(
        a,
        `${label}: headline box ${JSON.stringify(t)} overlaps ${s.name} ${JSON.stringify(s.r)} by ${a.toFixed(1)}px²`,
      ).toBeLessThanOrEqual(0.5);
    }
  }

  if (checkNav && m.nav) {
    expect(
      m.headline.y,
      `${label}: headline top ${m.headline.y} sits under the nav (bottom ${m.nav.y + m.nav.height})`,
    ).toBeGreaterThanOrEqual(m.nav.y + m.nav.height);
  }
}

async function revealAll(page: Page) {
  // walk the page so once-only reveals fire before a full-page screenshot
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = page.viewportSize()!.height;
  for (let y = 0; y < h; y += Math.round(vh * 0.6)) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page, 900);
}

async function shoot(page: Page, testInfo: TestInfo, mode: string) {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const base = `${testInfo.project.name}-${mode}`;
  const first = await page.screenshot();
  fs.writeFileSync(path.join(SHOTS_DIR, `${base}-hero.png`), first);
  await testInfo.attach(`${base}-hero`, { body: first, contentType: "image/png" });
  const full = await page.screenshot({ fullPage: true });
  fs.writeFileSync(path.join(SHOTS_DIR, `${base}-full.png`), full);
  await testInfo.attach(`${base}-full`, { body: full, contentType: "image/png" });
}

for (const mode of ["no-preference", "reduce"] as const) {
  test.describe(`motion ${mode}`, () => {
    test.use({ reducedMotion: mode });

    test("hero headline and SVG never overlap; no horizontal overflow", async ({ page }, testInfo) => {
      // The 3D island renders in software on CI runners, so full-page
      // screenshots of a moving WebGL canvas need more than the default time.
      test.setTimeout(180_000);
      await page.goto("/");
      await waitForHero(page);
      await settle(page);

      // 1. at rest
      await assertNoHorizontalOverflow(page, "at rest");
      await assertHeroClear(page, "at rest", true);

      // 2. pointer at the stage's corners (only where a fine pointer exists)
      const finePointer = !testInfo.project.use.hasTouch && !testInfo.project.use.isMobile;
      if (finePointer) {
        const stage = await page.locator("[data-hero-stage]").boundingBox();
        if (stage) {
          const corners: [number, number][] = [
            [stage.x + 4, stage.y + 4],
            [stage.x + stage.width - 4, stage.y + 4],
            [stage.x + 4, stage.y + stage.height - 4],
            [stage.x + stage.width - 4, stage.y + stage.height - 4],
          ];
          for (const [x, y] of corners) {
            await page.mouse.move(x, y, { steps: 6 });
            await settle(page, 700);
            await assertHeroClear(page, `pointer at ${Math.round(x)},${Math.round(y)}`, false);
            await assertNoHorizontalOverflow(page, `pointer at ${Math.round(x)},${Math.round(y)}`);
          }
          await page.mouse.move(2, 2);
        }
      }

      // 3. part-way through the hero's scroll
      const vh = page.viewportSize()!.height;
      await page.evaluate((top) => window.scrollTo(0, top), Math.round(vh * 0.35));
      await settle(page, 800);
      await assertHeroClear(page, "scrolled 35% of a screen", false);
      await assertNoHorizontalOverflow(page, "scrolled");

      // 4. whole page, then screenshots
      await revealAll(page);
      await assertNoHorizontalOverflow(page, "after reveal");
      await assertHeroClear(page, "back at top", true);
      await shoot(page, testInfo, mode);
    });
  });
}
