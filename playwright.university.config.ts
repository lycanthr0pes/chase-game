import { defineConfig, devices } from "@playwright/test";

const universityBasePath = "/~test-user/pcr8/chase-game";
const origin = "http://127.0.0.1:3201";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "university-static-export.spec.ts",
  forbidOnly: true,
  reporter: "line",
  outputDir: "test-results/university-static-export",
  use: {
    baseURL: `${origin}${universityBasePath}/`,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "university-static-export-chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run build && node scripts/static-export-server.mjs",
    env: {
      CHASE_STATIC_BASE_PATH: universityBasePath,
      CHASE_STATIC_PORT: "3201",
      NEXT_PUBLIC_BASE_PATH: universityBasePath,
    },
    reuseExistingServer: false,
    timeout: 180_000,
    url: `${origin}${universityBasePath}/`,
  },
});
