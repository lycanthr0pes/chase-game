import { constants } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";

import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";
import sharp from "sharp";

import { LEVELS, type ProgressV2 } from "../../lib/game";
import { encodeProgress, PROGRESS_STORAGE_KEY } from "../../lib/storage";
import { CANONICAL_LEVEL_FIXTURES } from "../fixtures/canonical-levels";

type DirectionCode = "U" | "R" | "D" | "L";
type VisualState =
  | "title"
  | "stage-select"
  | "play-ready"
  | "mouse-moving"
  | "invalid"
  | "help"
  | "stage-clear"
  | "game-clear";
type VisualViewport = "desktop" | "mobile";

const CLOCK_START = new Date("2026-08-01T09:59:59+09:00");
const CLOCK_PAUSE = new Date("2026-08-01T10:00:00+09:00");
const STAGE_THREE_READY_INPUT = CANONICAL_LEVEL_FIXTURES[2].qaInput.slice(0, 4);
const STAGE_THREE_SOLUTION = CANONICAL_LEVEL_FIXTURES[2].qaInput;
// Figma and Chromium rasterize live DotGothic16 text differently. Pixel assets
// are hash/pixel verified separately, so this threshold only absorbs text AA.
const COLOR_THRESHOLD = 0.22;
const MOBILE_DENSE_LIVE_TEXT_THRESHOLD = 0.35;
const MAX_DIFF_PIXEL_RATIO = 0.01;

const VISUAL_STATES = [
  "title",
  "stage-select",
  "play-ready",
  "mouse-moving",
  "invalid",
  "help",
  "stage-clear",
  "game-clear",
] as const satisfies readonly VisualState[];

const PROJECT_VIEWPORTS = {
  "visual-desktop": {
    name: "desktop",
    width: 1440,
    height: 900,
    dpr: 1,
  },
  "visual-desktop-dpr2": {
    name: "desktop",
    width: 1440,
    height: 900,
    dpr: 2,
  },
  "visual-mobile": {
    name: "mobile",
    width: 390,
    height: 844,
    dpr: 1,
  },
  "visual-mobile-dpr2": {
    name: "mobile",
    width: 390,
    height: 844,
    dpr: 2,
  },
} as const satisfies Record<
  string,
  { name: VisualViewport; width: number; height: number; dpr: 1 | 2 }
>;

const DIRECTION_BUTTON_NAMES = {
  U: "上へ移動",
  R: "右へ移動",
  D: "下へ移動",
  L: "左へ移動",
} as const satisfies Record<DirectionCode, string>;

const STAGE_SELECT_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: 3,
  completed: ["stage-01", "stage-02"],
  bestMovesByStage: {
    "stage-01": 8,
    "stage-02": 11,
  },
};

const GAME_CLEAR_BESTS = LEVELS.map(({ optimalMoves }) => optimalMoves);
const GAME_CLEAR_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: LEVELS.length,
  completed: LEVELS.map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    LEVELS.map((level, index) => [level.id, GAME_CLEAR_BESTS[index]]),
  ),
};

const VISUAL_STYLES = `
  *, *::before, *::after {
    animation: none !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
    transition: none !important;
  }

  nextjs-portal {
    display: none !important;
  }
`;

function projectViewport(testInfo: TestInfo) {
  const viewport = (
    PROJECT_VIEWPORTS as Partial<
      Record<
        string,
        { name: VisualViewport; width: number; height: number; dpr: 1 | 2 }
      >
    >
  )[testInfo.project.name];
  if (viewport === undefined) {
    throw new Error(
      `Visual tests require a configured visual project, received ${testInfo.project.name}.`,
    );
  }
  return viewport;
}

function screenshotColorThreshold(
  state: VisualState,
  viewport: VisualViewport,
): number {
  // Mobile Help, Stage Select, and Game Clear carry the densest live-text
  // areas. Their
  // measured layouts and pixel assets are verified separately; this only
  // absorbs the Figma/Chromium glyph-edge rasterization difference.
  return (state === "help" || state === "stage-select" || state === "game-clear")
    && viewport === "mobile"
    ? MOBILE_DENSE_LIVE_TEXT_THRESHOLD
    : COLOR_THRESHOLD;
}

interface ExpectedBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function expectBox(
  locator: Locator,
  expected: ExpectedBox,
  label: string,
): Promise<void> {
  const actual = await locator.boundingBox();
  if (actual === null) {
    throw new Error(`Missing canonical geometry target: ${label}.`);
  }

  for (const key of ["x", "y", "width", "height"] as const) {
    expect(
      Math.abs(actual[key] - expected[key]),
      `${label} ${key} must remain within the Figma ±2px contract`,
    ).toBeLessThanOrEqual(2);
  }
}

async function assertMobileHelpContract(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog", { name: "あそびかた" });
  const bodyCopy = dialog.locator(":scope > p");

  await expectBox(
    dialog,
    { x: 24, y: 196, width: 342, height: 452 },
    "mobile Help dialog",
  );
  await expectBox(
    dialog.getByRole("button", { name: "閉じる" }),
    { x: 306, y: 214, width: 44, height: 44 },
    "mobile Help close button",
  );
  await expectBox(
    bodyCopy.first(),
    { x: 40, y: 272, width: 310, height: 72 },
    "mobile Help first paragraph",
  );
  await expectBox(
    bodyCopy.last(),
    { x: 40, y: 592, width: 310, height: 40 },
    "mobile Help final paragraph",
  );
  await expect(dialog.getByRole("button")).toHaveCount(1);
  await expect(
    dialog.getByRole("button", { name: "とじる" }),
  ).toHaveCount(0);
  await expect(dialog).toHaveCSS("background-color", "rgb(255, 250, 240)");
  await expect(dialog).toHaveCSS("border-top-width", "4px");
  await expect(dialog).toHaveCSS("border-top-color", "rgb(56, 49, 58)");
  await expect(dialog).toHaveCSS("color", "rgb(37, 35, 42)");
}

async function assertDesktopHelpContract(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog", { name: "あそびかた" });
  const finalCopy = dialog.locator(":scope > p").last();

  await expectBox(
    dialog,
    { x: 460, y: 246, width: 520, height: 408 },
    "desktop Help dialog",
  );
  await expectBox(
    dialog.getByRole("button", { name: "閉じる" }),
    { x: 912, y: 272, width: 44, height: 44 },
    "desktop Help close button",
  );
  await expectBox(
    finalCopy,
    { x: 484, y: 590, width: 472, height: 40 },
    "desktop Help final paragraph",
  );
  await expect(finalCopy).toHaveCSS("line-height", "20px");
  await expect(dialog.getByRole("button")).toHaveCount(1);
  await expect(
    dialog.getByRole("button", { name: "とじる" }),
  ).toHaveCount(0);
}

async function requireFigmaBaseline(
  testInfo: TestInfo,
  baselineName: string,
): Promise<void> {
  const baselinePath = testInfo.snapshotPath(baselineName, {
    kind: "snapshot",
  });
  const expectedDirectory = path.resolve(
    process.cwd(),
    "tests/e2e/visual-baselines",
  );
  if (path.dirname(baselinePath) !== expectedDirectory) {
    throw new Error(
      `Visual snapshot path is outside the canonical Figma baseline directory: ${baselinePath}`,
    );
  }

  try {
    await access(baselinePath, constants.R_OK);
  } catch {
    throw new Error(
      `Missing canonical Figma baseline: ${baselinePath}. The visual harness will not generate it, including with --update-snapshots.`,
    );
  }

  if (testInfo.config.updateSnapshots !== "none") {
    throw new Error(
      "QA-06 baselines are Figma exports. Playwright --update-snapshots is disabled; export and register the canonical Figma PNG instead.",
    );
  }
}

async function seedProgress(page: Page, progress: ProgressV2): Promise<void> {
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, value),
    {
      key: PROGRESS_STORAGE_KEY,
      value: encodeProgress(progress),
    },
  );
}

async function openApp(
  page: Page,
  expectedScreen: "title" | "stage-select" | "game-clear",
  progress?: ProgressV2,
): Promise<void> {
  if (progress !== undefined) {
    await seedProgress(page, progress);
  }

  await page.clock.install({ time: CLOCK_START });
  await page.clock.pauseAt(CLOCK_PAUSE);
  await page.goto("/");
  await expect(page.locator(`[data-screen="${expectedScreen}"]`)).toBeVisible();
}

function playRoot(page: Page) {
  return page.getByTestId("game-play");
}

function moveMetric(page: Page) {
  return playRoot(page)
    .getByRole("group", { name: "ゲーム情報" })
    .getByText("手数", { exact: true })
    .locator("..");
}

function directionCode(value: string): DirectionCode {
  if (value !== "U" && value !== "R" && value !== "D" && value !== "L") {
    throw new TypeError(`Unknown visual direction ${value}.`);
  }
  return value;
}

async function clickMove(page: Page, direction: DirectionCode): Promise<void> {
  const button = page.getByRole("button", {
    name: DIRECTION_BUTTON_NAMES[direction],
  });
  await expect(button).toBeEnabled();
  await button.click();
}

async function completeTurn(
  page: Page,
  direction: DirectionCode,
): Promise<void> {
  await clickMove(page, direction);
  await page.clock.runFor(160);
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "idle",
  );
}

async function playInput(page: Page, input: string): Promise<void> {
  for (const value of input) {
    await completeTurn(page, directionCode(value));
  }
}

async function openStageThree(page: Page): Promise<void> {
  await openApp(page, "stage-select", STAGE_SELECT_PROGRESS);
  await page
    .getByRole("button", { name: "ステージ3、いまのステージ" })
    .click();
  await expect(playRoot(page)).toHaveAttribute("data-stage-index", "2");
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "idle",
  );
}

async function prepareReadyStageThree(page: Page): Promise<void> {
  await openStageThree(page);
  await playInput(page, STAGE_THREE_READY_INPUT);
  await expect(moveMetric(page)).toHaveText(/^手数\s*4$/);
  await expect(page.getByRole("img", { name: /7行7列の盤面/ })).toHaveAccessibleName(
    /猫は3行2列。ネズミは2行6列。手数4。猫の番です。/,
  );
}

async function prepareTitle(page: Page): Promise<void> {
  await openApp(page, "title");
  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();
}

async function prepareStageSelect(page: Page): Promise<void> {
  await openApp(page, "stage-select", STAGE_SELECT_PROGRESS);
  await expect(
    page.getByRole("heading", { name: "ステージをえらぶ" }),
  ).toBeVisible();
}

async function preparePlayReady(page: Page): Promise<void> {
  await prepareReadyStageThree(page);
}

async function prepareMouseMoving(page: Page): Promise<void> {
  await prepareReadyStageThree(page);
  await clickMove(page, "D");
  await page.clock.runFor(80);
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "actorsMove",
  );
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "true");
  await expect(moveMetric(page)).toHaveText(/^手数\s*5$/);
}

async function prepareInvalid(page: Page): Promise<void> {
  await prepareReadyStageThree(page);
  await clickMove(page, "L");
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "blocked",
  );
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false");
  await expect(moveMetric(page)).toHaveText(/^手数\s*4$/);
  await expect(page.getByTestId("board-blocked-feedback")).toBeVisible();
}

async function prepareHelp(page: Page): Promise<void> {
  await prepareReadyStageThree(page);
  await page.getByRole("button", { name: "遊び方を開く" }).click();
  await expect(page.getByRole("dialog", { name: "あそびかた" })).toBeVisible();
}

async function prepareStageClear(page: Page): Promise<void> {
  await openStageThree(page);
  await playInput(page, STAGE_THREE_SOLUTION.slice(0, -1));
  await clickMove(page, directionCode(STAGE_THREE_SOLUTION.at(-1) ?? ""));
  await page.clock.runFor(400);
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "captured",
  );
  await expect(
    page.getByRole("dialog", { name: "ステージクリア" }),
  ).toBeVisible();
}

async function prepareGameClear(page: Page): Promise<void> {
  await openApp(page, "game-clear", GAME_CLEAR_PROGRESS);
  await expect(page.getByRole("heading", { name: "ゲームクリア" })).toBeVisible();
}

const PREPARE_STATE = {
  title: prepareTitle,
  "stage-select": prepareStageSelect,
  "play-ready": preparePlayReady,
  "mouse-moving": prepareMouseMoving,
  invalid: prepareInvalid,
  help: prepareHelp,
  "stage-clear": prepareStageClear,
  "game-clear": prepareGameClear,
} as const satisfies Record<VisualState, (page: Page) => Promise<void>>;

async function settleScreenTransition(page: Page): Promise<void> {
  const outgoing = page.locator('[data-transition-layer="outgoing"]');
  if ((await outgoing.count()) === 0) {
    return;
  }

  await page.evaluate(async () => {
    const layers = document.querySelectorAll<HTMLElement>(
      '[data-transition-layer="incoming"], [data-transition-layer="outgoing"]',
    );
    const animations = Array.from(layers).flatMap((layer) =>
      layer.getAnimations(),
    );
    for (const animation of animations) {
      animation.play();
    }
    await Promise.all(
      animations.map((animation) => animation.finished.catch(() => undefined)),
    );
  });
  await expect(outgoing).toHaveCount(0);
}

async function stabilizeForScreenshot(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.mouse.move(0, 0);
  await settleScreenTransition(page);
  await page.addStyleTag({ content: VISUAL_STYLES });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images, (image) => image.decode().catch(() => undefined)),
    );
    const backgroundUrls = new Set<string>();
    for (const element of document.querySelectorAll("*")) {
      const backgroundImage = getComputedStyle(element).backgroundImage;
      for (const match of backgroundImage.matchAll(
        /url\((?:"([^"]+)"|'([^']+)'|([^'")]+))\)/g,
      )) {
        const source = match[1] ?? match[2] ?? match[3];
        if (source !== undefined) {
          backgroundUrls.add(new URL(source.trim(), document.baseURI).href);
        }
      }
    }
    await Promise.all(
      Array.from(backgroundUrls, async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode().catch(() => undefined);
      }),
    );
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.scrollTo(0, 0);
    void document.body.offsetHeight;
  });
}

test.describe("QA-06 canonical Figma visual regression", () => {
  for (const state of VISUAL_STATES) {
    test(state, async ({ page }, testInfo) => {
      const viewport = projectViewport(testInfo);
      const baselineName = `${state}-${viewport.name}.png`;
      await requireFigmaBaseline(testInfo, baselineName);

      expect(page.viewportSize()).toEqual({
        width: viewport.width,
        height: viewport.height,
      });
      await PREPARE_STATE[state](page);
      const deviceContract = await page.evaluate(() => ({
        dpr: window.devicePixelRatio,
        zoom: window.visualViewport?.scale ?? 1,
      }));
      expect(deviceContract).toEqual({ dpr: viewport.dpr, zoom: 1 });
      await stabilizeForScreenshot(page);
      if (state === "help") {
        if (viewport.name === "mobile") {
          await assertMobileHelpContract(page);
        } else {
          await assertDesktopHelpContract(page);
        }
      }

      const actual = await page.screenshot({
        animations: "disabled",
        caret: "hide",
        fullPage: false,
        scale: "css",
      });
      const metadata = await sharp(actual).metadata();
      expect(metadata.width).toBe(viewport.width);
      expect(metadata.height).toBe(viewport.height);

      expect(actual).toMatchSnapshot(baselineName, {
        maxDiffPixelRatio: MAX_DIFF_PIXEL_RATIO,
        threshold: screenshotColorThreshold(state, viewport.name),
      });
    });
  }
});
