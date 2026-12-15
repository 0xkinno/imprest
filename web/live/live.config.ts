import { defineConfig } from "@playwright/test";

// Runs against the live site and the live Onyx chain. Nothing is mocked:
// every payment and every refused try is a real transaction.
export default defineConfig({
  testDir: ".",
  outputDir: "./out",
  timeout: (Number(process.env.WAIT_MIN ?? 30) + 25) * 60_000,
  workers: 1,
  expect: { timeout: 60_000 },
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "https://imprest-lyart.vercel.app",
    viewport: { width: 1280, height: 800 },
    video: { mode: "on", size: { width: 1280, height: 800 } },
    launchOptions: { slowMo: 250 },
    actionTimeout: 60_000,
    navigationTimeout: 60_000,
  },
});
