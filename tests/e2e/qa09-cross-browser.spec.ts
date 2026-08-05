import {
  expect,
  test as base,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";

import { PROGRESS_STORAGE_KEY } from "../../lib/storage";
import { CANONICAL_LEVEL_FIXTURES } from "../fixtures/canonical-levels";

interface RuntimeFailures {
  consoleErrors: string[];
  pageErrors: string[];
  requestFailures: string[];
  errorResponses: string[];
}

interface ProgressSnapshot {
  version: number;
  highestUnlocked: number;
  completed: string[];
  bestMovesByStage: Record<string, number>;
}

const APP_HOSTS = new Set(["127.0.0.1", "localhost"]);
const TOUCH_PREFLIGHT_PREFIX = "ios-webkit-emulation";
const STAGE_EIGHT_PROGRESS: ProgressSnapshot = {
  version: 2,
  highestUnlocked: 8,
  completed: Array.from(
    { length: 7 },
    (_, index) => `stage-${String(index + 1).padStart(2, "0")}`,
  ),
  bestMovesByStage: {
    "stage-01": 8,
    "stage-02": 11,
    "stage-03": 14,
    "stage-04": 17,
    "stage-05": 20,
    "stage-06": 23,
    "stage-07": 26,
  },
};

const DIRECTION_NAME_BY_CODE = {
  U: "上へ移動",
  R: "右へ移動",
  D: "下へ移動",
  L: "左へ移動",
} as const;

function isAppHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      APP_HOSTS.has(url.hostname)
    );
  } catch {
    return false;
  }
}

const test = base.extend<{ runtimeFailures: RuntimeFailures }>({
  runtimeFailures: async ({ page }, runTest) => {
    const failures: RuntimeFailures = {
      consoleErrors: [],
      pageErrors: [],
      requestFailures: [],
      errorResponses: [],
    };

    page.on("console", (message) => {
      if (message.type() === "error") {
        const location = message.location();
        const source =
          location.url.length > 0
            ? `${location.url}:${location.lineNumber}:${location.columnNumber}`
            : "unknown source";
        failures.consoleErrors.push(`${message.text()} (${source})`);
      }
    });
    page.on("pageerror", (error) => {
      failures.pageErrors.push(error.stack ?? error.message);
    });
    page.on("requestfailed", (request) => {
      if (isAppHttpUrl(request.url())) {
        failures.requestFailures.push(
          `${request.method()} ${request.url()} ${request.failure()?.errorText ?? "unknown failure"}`,
        );
      }
    });
    page.on("response", (response) => {
      if (isAppHttpUrl(response.url()) && response.status() >= 400) {
        failures.errorResponses.push(
          `${response.status()} ${response.request().method()} ${response.url()}`,
        );
      }
    });

    await runTest(failures);

    expect.soft(failures.consoleErrors, "console.error messages").toEqual([]);
    expect.soft(failures.pageErrors, "uncaught page errors").toEqual([]);
    expect.soft(failures.requestFailures, "failed app requests").toEqual([]);
    expect.soft(failures.errorResponses, "4xx/5xx app responses").toEqual([]);
  },
});

function usesTouchPreflight(testInfo: TestInfo): boolean {
  return testInfo.project.name.startsWith(TOUCH_PREFLIGHT_PREFIX);
}

async function activate(
  target: Locator,
  testInfo: TestInfo,
): Promise<void> {
  if (usesTouchPreflight(testInfo)) {
    await target.tap();
    return;
  }
  await target.click();
}

function playRoot(page: Page): Locator {
  return page.getByTestId("game-play");
}

function directionButton(page: Page, name: string): Locator {
  return page.getByRole("button", { name });
}

function moveMetric(page: Page): Locator {
  return playRoot(page)
    .getByRole("group", { name: "ゲーム情報" })
    .getByText("手数", { exact: true })
    .locator("..");
}

async function expectMoveCount(page: Page, moves: number): Promise<void> {
  await expect(moveMetric(page)).toHaveText(new RegExp(`^手数\\s*${moves}$`));
}

function expectIntegerCssPixel(value: number, description: string): void {
  expect(value, `${description} must be an integer CSS pixel`).toBe(
    Math.round(value),
  );
}

async function readProgress(page: Page): Promise<ProgressSnapshot | null> {
  return page.evaluate((storageKey) => {
    const raw = window.localStorage.getItem(storageKey);
    return raw === null ? null : (JSON.parse(raw) as ProgressSnapshot);
  }, PROGRESS_STORAGE_KEY);
}

async function openProductionApp(page: Page): Promise<void> {
  const response = await page.goto("/");
  expect(response?.headers()["x-chase-static-export"]).toBe("1");
}

async function expectDevtoolsDiscoveryAcknowledged(page: Page): Promise<void> {
  const response = await page.request.get(
    "/.well-known/appspecific/com.chrome.devtools.json",
  );
  expect(response.status()).toBe(204);
  expect(response.headers()["x-chase-static-export"]).toBe("1");
}

async function writeProgress(
  page: Page,
  progress: ProgressSnapshot,
): Promise<void> {
  await page.evaluate(
    ({ storageKey, value }) => {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    },
    { storageKey: PROGRESS_STORAGE_KEY, value: progress },
  );
}

async function expectBoardGeometry(page: Page, context: string): Promise<void> {
  const gamePlay = playRoot(page);
  const board = gamePlay.getByRole("img");
  await expect(board).toBeVisible();
  await expect(gamePlay).toHaveAttribute("data-pixel-scale", /^[12]$/);

  const metrics = await board.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const tile = element.querySelector<HTMLElement>(
      '[data-testid="board-tile"]',
    );
    if (tile === null) {
      throw new Error("The board has no rendered tile.");
    }
    const tileBounds = tile.getBoundingClientRect();
    return {
      board: {
        left: bounds.left,
        right: bounds.right,
        top: bounds.top,
        bottom: bounds.bottom,
        width: bounds.width,
        height: bounds.height,
      },
      tile: {
        x: tileBounds.x,
        y: tileBounds.y,
        width: tileBounds.width,
        height: tileBounds.height,
        imageRendering: window.getComputedStyle(tile).imageRendering,
      },
      viewport: {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      },
    };
  });

  expect(metrics.board.left, `${context}: board left`).toBeGreaterThanOrEqual(0);
  expect(metrics.board.right, `${context}: board right`).toBeLessThanOrEqual(
    metrics.viewport.width,
  );
  expect(metrics.board.top, `${context}: board top`).toBeGreaterThanOrEqual(0);
  expect(metrics.board.bottom, `${context}: board bottom`).toBeLessThanOrEqual(
    metrics.viewport.height,
  );
  expectIntegerCssPixel(metrics.board.width, `${context}: board width`);
  expectIntegerCssPixel(metrics.board.height, `${context}: board height`);
  expectIntegerCssPixel(metrics.tile.x, `${context}: first tile x`);
  expectIntegerCssPixel(metrics.tile.y, `${context}: first tile y`);
  expectIntegerCssPixel(metrics.tile.width, `${context}: first tile width`);
  expectIntegerCssPixel(metrics.tile.height, `${context}: first tile height`);
  expect(["crisp-edges", "pixelated"]).toContain(metrics.tile.imageRendering);
}

async function expectContainedControls(
  page: Page,
  context: string,
): Promise<void> {
  const metrics = await page.getByTestId("app-root").evaluate((root) => {
    const viewportWidth = document.documentElement.clientWidth;
    const visibleControls = Array.from(
      root.querySelectorAll<HTMLElement>(
        "button, a[href], input, select, textarea, [role='button']",
      ),
    )
      .filter((element) => {
        const style = window.getComputedStyle(element);
        const bounds = element.getBoundingClientRect();
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          bounds.width > 0 &&
          bounds.height > 0
        );
      })
      .map((element) => {
        const bounds = element.getBoundingClientRect();
        return {
          name:
            element.getAttribute("aria-label") ??
            element.textContent?.trim() ??
            element.tagName,
          left: bounds.left,
          right: bounds.right,
          width: bounds.width,
          height: bounds.height,
        };
      });

    return {
      viewportWidth,
      scrollWidth: document.documentElement.scrollWidth,
      undersized: visibleControls.filter(
        ({ width, height }) => width < 44 || height < 44,
      ),
      horizontallyClipped: visibleControls.filter(
        ({ left, right }) => left < 0 || right > viewportWidth,
      ),
    };
  });

  expect(
    metrics.scrollWidth,
    `${context}: document must not overflow horizontally`,
  ).toBeLessThanOrEqual(metrics.viewportWidth);
  expect(
    metrics.undersized,
    `${context}: visible controls smaller than 44x44px`,
  ).toEqual([]);
  expect(
    metrics.horizontallyClipped,
    `${context}: controls outside the viewport`,
  ).toEqual([]);
}

test.beforeEach(async ({ page, runtimeFailures }) => {
  void runtimeFailures;
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("Linux preflight: 起動、Help、アセット読込に実行時エラーがない", async ({
  page,
}, testInfo) => {
  await openProductionApp(page);
  await expectDevtoolsDiscoveryAcknowledged(page);

  await expect(page).toHaveTitle("猫とネズミの おいかけっこ");
  await expect(
    page.getByRole("main", { name: "猫とネズミのゲーム" }),
  ).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();

  const faviconPath = "/assets/pixel/icons/favicon.png";
  await expect(page.locator('link[rel~="icon"]')).toHaveAttribute(
    "href",
    faviconPath,
  );
  await expect(page.locator('link[rel~="icon"]')).toHaveAttribute(
    "type",
    "image/png",
  );
  await expect(page.locator('link[rel~="icon"]')).toHaveAttribute(
    "sizes",
    "32x32",
  );
  const faviconResponse = await page.request.get(
    new URL(faviconPath, page.url()).toString(),
  );
  expect(faviconResponse.status()).toBe(200);
  expect(faviconResponse.headers()["content-type"]).toBe("image/png");

  const requiredAssets = [
    "/assets/pixel/headings/title.png",
    "/assets/pixel/actors/cat.png",
    "/assets/pixel/actors/mouse.png",
    "/assets/pixel/tiles/floor.png",
    "/assets/pixel/tiles/wall.png",
  ];
  await expect
    .poll(() =>
      page.evaluate((paths) => {
        const loaded = new Set(
          performance
            .getEntriesByType("resource")
            .map((entry) => new URL(entry.name).pathname),
        );
        return paths.filter((path) => !loaded.has(path));
      }, requiredAssets),
    )
    .toEqual([]);

  await activate(page.getByRole("button", { name: "遊び方" }), testInfo);
  const dialog = page.getByRole("dialog", { name: "あそびかた" });
  await expect(dialog).toBeVisible();
  await activate(dialog.getByRole("button", { name: "閉じる" }), testInfo);
  await expect(dialog).toHaveCount(0);
});

test("Linux preflight: Stage 1主要フローと保存復元", async ({
  page,
}, testInfo) => {
  await openProductionApp(page);
  await activate(
    page.getByRole("button", { name: "ゲームを始める" }),
    testInfo,
  );
  await expect(playRoot(page)).toHaveAttribute("data-stage-index", "0");
  await expectMoveCount(page, 0);

  await activate(directionButton(page, "左へ移動"), testInfo);
  await expectMoveCount(page, 0);
  await expect(page.getByRole("status")).toContainText(
    "猫はそこには進めません。ネズミは動きません。",
  );

  await activate(directionButton(page, "右へ移動"), testInfo);
  await expectMoveCount(page, 1);
  await activate(page.getByRole("button", { name: "1手戻す" }), testInfo);
  await expectMoveCount(page, 0);

  await activate(directionButton(page, "右へ移動"), testInfo);
  await expectMoveCount(page, 1);
  await activate(
    page.getByRole("button", { name: "最初からやり直す" }),
    testInfo,
  );
  await expectMoveCount(page, 0);

  for (const code of CANONICAL_LEVEL_FIXTURES[0].qaInput) {
    const direction = DIRECTION_NAME_BY_CODE[code as keyof typeof DIRECTION_NAME_BY_CODE];
    await activate(directionButton(page, direction), testInfo);
  }

  const result = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(result).toBeVisible();
  await expect.poll(() => readProgress(page)).toEqual({
    version: 2,
    highestUnlocked: 2,
    completed: ["stage-01"],
    bestMovesByStage: { "stage-01": 8 },
  });

  await activate(
    result.getByRole("button", { name: "ステージ選択" }),
    testInfo,
  );
  await expect(
    page.getByRole("button", { name: "ステージ2、いまのステージ" }),
  ).toBeEnabled();

  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "ステージをえらぶ" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "ステージ1、クリア済み、ベスト8手",
    }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "ステージ2、いまのステージ" }),
  ).toBeEnabled();
  expect(await readProgress(page)).toEqual({
    version: 2,
    highestUnlocked: 2,
    completed: ["stage-01"],
    bestMovesByStage: { "stage-01": 8 },
  });
});

test("Linux preflight: viewport内配置、44px操作領域、整数pixel scale", async ({
  page,
}, testInfo) => {
  await openProductionApp(page);
  await expectContainedControls(page, "title");

  await activate(
    page.getByRole("button", { name: "ゲームを始める" }),
    testInfo,
  );
  await expectContainedControls(page, "play");

  await expectBoardGeometry(page, "Stage 1");

  await writeProgress(page, STAGE_EIGHT_PROGRESS);
  await page.reload();
  const stageEight = page.getByRole("button", {
    name: "ステージ8、いまのステージ",
  });
  await expect(stageEight).toBeEnabled();
  await activate(stageEight, testInfo);
  await expect(playRoot(page)).toHaveAttribute("data-stage-index", "7");
  await expectContainedControls(page, "Stage 8 play");
  await expectBoardGeometry(page, "Stage 8 9x9 board");

  if (testInfo.project.name === "chromium-engine") {
    await page.setViewportSize({ width: 700, height: 1_024 });
    await expect(playRoot(page)).toHaveAttribute("data-pixel-scale", "2");
    await expectContainedControls(page, "Stage 8 700x1024 play");
    await expectBoardGeometry(page, "Stage 8 700x1024 2x board");
  }
});
