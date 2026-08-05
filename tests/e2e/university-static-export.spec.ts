import { expect, test } from "@playwright/test";

const BASE_PATH = "/~test-user/pcr8/chase-game";
const STATIC_EXPORT_HEADER = "x-chase-static-export";
const DEVTOOLS_DISCOVERY_PATH =
  "/.well-known/appspecific/com.chrome.devtools.json";

test("大学の個人ページ配下で全resourceとゲーム起動を配信できる", async ({
  page,
  request,
}) => {
  const failedRequests: string[] = [];
  const applicationPaths = new Set<string>();

  page.on("requestfailed", (failedRequest) => {
    failedRequests.push(failedRequest.url());
  });
  page.on("request", (browserRequest) => {
    const url = new URL(browserRequest.url());
    if (
      url.origin === "http://127.0.0.1:3201" &&
      url.pathname !== DEVTOOLS_DISCOVERY_PATH
    ) {
      applicationPaths.add(url.pathname);
    }
  });

  const response = await page.goto("./");
  expect(response).not.toBeNull();
  expect(response?.ok()).toBe(true);
  expect(response?.headers()[STATIC_EXPORT_HEADER]).toBe("1");

  const start = page.getByRole("button", { name: "ゲームを始める" });
  await expect(start).toBeVisible();
  await start.click();
  await expect(page.getByRole("heading", { name: "ステージ 1" })).toBeVisible();
  await expect(page.locator("[data-testid='board-tile']").first()).toBeVisible();

  await expect
    .poll(async () =>
      page.locator("img").evaluateAll((images) =>
        images.every(
          (image) =>
            image instanceof HTMLImageElement &&
            image.complete &&
            image.naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);

  expect(failedRequests).toEqual([]);
  expect(
    [...applicationPaths].some((path) =>
      path.startsWith(`${BASE_PATH}/_next/static/`),
    ),
  ).toBe(true);
  expect(
    [...applicationPaths].some((path) =>
      path.startsWith(`${BASE_PATH}/assets/pixel/`),
    ),
  ).toBe(true);
  expect(
    [...applicationPaths].every(
      (path) => path === BASE_PATH || path.startsWith(`${BASE_PATH}/`),
    ),
  ).toBe(true);
  expect([...applicationPaths].some((path) => path.startsWith("/_next/"))).toBe(
    false,
  );
  expect([...applicationPaths].some((path) => path.startsWith("/assets/"))).toBe(
    false,
  );

  const originRoot = await request.get("http://127.0.0.1:3201/");
  expect(originRoot.status()).toBe(404);
});
