import { defineConfig, devices } from "@playwright/test";

const qa10MediaPreference = {
  reducedMotion: "no-preference" as const,
};

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "qa10-performance.spec.ts",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: "line",
  outputDir: "test-results/qa10-performance",
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: "http://127.0.0.1:3300",
    locale: "ja-JP",
    ...qa10MediaPreference,
    timezoneId: "Asia/Tokyo",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "qa10-static-export-chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: "node tests/e2e/support/static-export-server.mjs",
    env: { CHASE_STATIC_PORT: "3300" },
    reuseExistingServer: false,
    timeout: 30_000,
    url: "http://127.0.0.1:3300",
  },
});
