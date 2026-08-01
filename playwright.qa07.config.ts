import { defineConfig, devices } from "@playwright/test";

const qa07Use = {
  ...devices["Desktop Chrome"],
  browserName: "chromium" as const,
  colorScheme: "light" as const,
  locale: "ja-JP",
  reducedMotion: "no-preference" as const,
  timezoneId: "Asia/Tokyo",
  trace: "retain-on-failure" as const,
};

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "qa07-pixel-states.spec.ts",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: "line",
  outputDir: "test-results/qa07-pixel-states",
  use: {
    baseURL: "http://127.0.0.1:3100",
    ...qa07Use,
  },
  projects: [
    {
      name: "qa07-mobile-dpr1",
      use: {
        ...qa07Use,
        deviceScaleFactor: 1,
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "qa07-mobile-dpr2",
      use: {
        ...qa07Use,
        deviceScaleFactor: 2,
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "qa07-desktop-dpr1",
      use: {
        ...qa07Use,
        deviceScaleFactor: 1,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "qa07-desktop-dpr2",
      use: {
        ...qa07Use,
        deviceScaleFactor: 2,
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
