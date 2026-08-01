import { defineConfig, devices } from "@playwright/test";

const visualUse = {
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
  testMatch: "visual-regression.spec.ts",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: "line",
  outputDir: "test-results/visual-regression",
  snapshotPathTemplate: "{testDir}/visual-baselines/{arg}{ext}",
  updateSnapshots: "none",
  use: {
    baseURL: "http://127.0.0.1:3100",
    ...visualUse,
  },
  projects: [
    {
      name: "visual-desktop",
      use: {
        ...visualUse,
        deviceScaleFactor: 1,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "visual-desktop-dpr2",
      use: {
        ...visualUse,
        deviceScaleFactor: 2,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "visual-mobile",
      use: {
        ...visualUse,
        deviceScaleFactor: 1,
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "visual-mobile-dpr2",
      use: {
        ...visualUse,
        deviceScaleFactor: 2,
        viewport: { width: 390, height: 844 },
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
