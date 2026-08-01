import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "qa04-storage-static.spec.ts",
  grep: /\[static-export\]/,
  forbidOnly: true,
  reporter: "line",
  outputDir: "test-results/static-export",
  use: {
    baseURL: "http://127.0.0.1:3200",
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "static-export-chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command:
      "npm run build && node tests/e2e/support/static-export-server.mjs",
    env: { CHASE_STATIC_PORT: "3200" },
    reuseExistingServer: false,
    timeout: 180_000,
    url: "http://127.0.0.1:3200",
  },
});
