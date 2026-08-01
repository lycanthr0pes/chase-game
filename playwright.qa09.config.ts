import { defineConfig, devices } from "@playwright/test";

/*
 * QA-09 Linux preflight only.
 *
 * The `*-engine` projects use Playwright-patched browser engines. The WebKit
 * and iPhone projects are useful compatibility signals, but they do not
 * certify branded macOS Safari or Safari running on a real iOS device.
 * `chrome-stable` and `edge-stable` require their branded channel binaries to
 * be installed separately. A machine with only Playwright Chromium can still
 * run this suite with `--project=chromium-engine`.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "qa09-cross-browser.spec.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "line",
  outputDir: "test-results/qa09-cross-browser",
  use: {
    baseURL: "http://127.0.0.1:3300",
    colorScheme: "light" as const,
    contextOptions: { reducedMotion: "reduce" },
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "retain-on-failure" as const,
  },
  projects: [
    {
      name: "chromium-engine",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
      },
    },
    {
      name: "chrome-stable",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
      },
    },
    {
      name: "edge-stable",
      use: {
        ...devices["Desktop Edge"],
        channel: "msedge",
      },
    },
    {
      name: "firefox-engine",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit-linux-preflight",
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "ios-webkit-emulation-preflight",
      use: { ...devices["iPhone 16"] },
    },
    {
      name: "ios-webkit-emulation-landscape-preflight",
      use: { ...devices["iPhone 16 landscape"] },
    },
  ],
  webServer: {
    command: "npm run build && node tests/e2e/support/static-export-server.mjs",
    env: { CHASE_STATIC_PORT: "3300" },
    url: "http://127.0.0.1:3300",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
