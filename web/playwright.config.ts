import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3100);
const BASE_URL = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

// Fixture values for the test build: the chain is mocked in tests/mock-chain.ts,
// so these addresses only have to be well formed. The break key is the public
// test key 0x01..0x20, never a real card.
export const TEST_ENV = {
  NEXT_PUBLIC_DEPLOYER: "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5",
  NEXT_PUBLIC_LIVE_ONYX: "1",
  NEXT_PUBLIC_LIVE_MAINNET: "0",
  NEXT_PUBLIC_BREAK_OWNER: "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5",
  NEXT_PUBLIC_BREAK_KEY: "0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20",
};

const phone = (d: (typeof devices)[string], w: number, h: number) => ({
  ...d,
  viewport: { width: w, height: h },
  defaultBrowserType: "chromium" as const,
});

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Every project runs in Chromium, so CI needs one browser.
  projects: [
    { name: "iphone-15", use: phone(devices["iPhone 13"], 390, 844) },
    { name: "pixel-7", use: phone(devices["Pixel 7"], 412, 915) },
    { name: "ipad-mini", use: phone(devices["iPad Mini"], 768, 1024) },
    { name: "desktop-1366", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } } },
    { name: "desktop-1920", use: { ...devices["Desktop Chrome"], viewport: { width: 1920, height: 1080 } } },
  ],
  // Test the production build: dev mode adds overlays and slower hydration.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        // CI builds in its own step first
        command: process.env.CI ? `npx next start -p ${PORT}` : `npm run build && npx next start -p ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
        env: TEST_ENV,
      },
});
