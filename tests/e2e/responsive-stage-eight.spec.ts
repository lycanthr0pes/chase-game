import {
  expect,
  test,
  type Page,
  type TestInfo,
} from "@playwright/test";

import { LEVELS, type ProgressV2 } from "../../lib/game";
import { encodeProgress, PROGRESS_STORAGE_KEY } from "../../lib/storage";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

interface RelativeBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ViewportContract {
  name: string;
  viewport: { width: number; height: number };
  mode: "mobile" | "compact" | "desktop" | "low-height-landscape";
  arrangement: "stacked" | "side-rail";
  scale: 1 | 2;
  utilityLayout: "vertical" | "horizontal";
  root: RelativeBox;
  elements: {
    board: RelativeBox;
    hud: RelativeBox;
    status?: RelativeBox;
    dpad: RelativeBox;
    utility: RelativeBox;
  };
  contentGap: number;
  controlsGap: number;
  statusTrackHeight: 0 | 48;
  safePadding: { top: number; right: number; bottom: number; left: number };
}

const VIEWPORT_CONTRACTS = [
  {
    name: "320x568 mobile short",
    viewport: { width: 320, height: 568 },
    mode: "mobile",
    arrangement: "stacked",
    scale: 1,
    utilityLayout: "vertical",
    root: { x: 12, y: 24, width: 296, height: 520 },
    elements: {
      board: { x: 0, y: 72, width: 296, height: 296 },
      hud: { x: 8, y: 0, width: 280, height: 64 },
      dpad: { x: 24, y: 376, width: 144, height: 144 },
      utility: { x: 180, y: 402, width: 92, height: 92 },
    },
    contentGap: 8,
    controlsGap: 12,
    statusTrackHeight: 0,
    safePadding: { top: 24, right: 12, bottom: 24, left: 12 },
  },
  {
    name: "390x844 mobile canonical",
    viewport: { width: 390, height: 844 },
    mode: "mobile",
    arrangement: "stacked",
    scale: 1,
    utilityLayout: "vertical",
    root: { x: 16, y: 112, width: 358, height: 572 },
    elements: {
      board: { x: 31, y: 104, width: 296, height: 296 },
      hud: { x: 39, y: 16, width: 280, height: 64 },
      status: { x: 16, y: 92, width: 326, height: 0 },
      dpad: { x: 53, y: 412, width: 144, height: 144 },
      utility: { x: 213, y: 438, width: 92, height: 92 },
    },
    contentGap: 12,
    controlsGap: 16,
    statusTrackHeight: 0,
    safePadding: { top: 16, right: 16, bottom: 16, left: 16 },
  },
  {
    name: "768x1024 compact",
    viewport: { width: 768, height: 1024 },
    mode: "compact",
    arrangement: "stacked",
    scale: 2,
    utilityLayout: "vertical",
    root: { x: 56, y: 56, width: 656, height: 912 },
    elements: {
      board: { x: 32, y: 128, width: 592, height: 592 },
      hud: { x: 188, y: 32, width: 280, height: 64 },
      status: { x: 32, y: 112, width: 592, height: 0 },
      dpad: { x: 202, y: 736, width: 144, height: 144 },
      utility: { x: 362, y: 762, width: 92, height: 92 },
    },
    contentGap: 16,
    controlsGap: 16,
    statusTrackHeight: 0,
    safePadding: { top: 16, right: 16, bottom: 16, left: 16 },
  },
  {
    name: "844x390 low-height landscape",
    viewport: { width: 844, height: 390 },
    mode: "low-height-landscape",
    arrangement: "side-rail",
    scale: 1,
    utilityLayout: "horizontal",
    root: { x: 114, y: 21, width: 616, height: 348 },
    elements: {
      board: { x: 12, y: 26, width: 296, height: 296 },
      hud: { x: 324, y: 12, width: 280, height: 64 },
      status: { x: 324, y: 108, width: 280, height: 0 },
      dpad: { x: 392, y: 140, width: 144, height: 144 },
      utility: { x: 352, y: 292, width: 224, height: 44 },
    },
    contentGap: 8,
    controlsGap: 16,
    statusTrackHeight: 48,
    safePadding: { top: 12, right: 12, bottom: 12, left: 12 },
  },
  {
    name: "1280x720 desktop",
    viewport: { width: 1280, height: 720 },
    mode: "desktop",
    arrangement: "side-rail",
    scale: 2,
    utilityLayout: "horizontal",
    root: { x: 156, y: 32, width: 968, height: 656 },
    elements: {
      board: { x: 32, y: 32, width: 592, height: 592 },
      hud: { x: 656, y: 134, width: 280, height: 104 },
      status: { x: 656, y: 278, width: 280, height: 0 },
      dpad: { x: 724, y: 318, width: 144, height: 144 },
      utility: { x: 684, y: 478, width: 224, height: 44 },
    },
    contentGap: 16,
    controlsGap: 32,
    statusTrackHeight: 48,
    safePadding: { top: 16, right: 16, bottom: 16, left: 16 },
  },
  {
    name: "1440x900 desktop canonical",
    viewport: { width: 1440, height: 900 },
    mode: "desktop",
    arrangement: "side-rail",
    scale: 2,
    utilityLayout: "horizontal",
    root: { x: 236, y: 122, width: 968, height: 656 },
    elements: {
      board: { x: 32, y: 32, width: 592, height: 592 },
      hud: { x: 656, y: 134, width: 280, height: 104 },
      status: { x: 656, y: 278, width: 280, height: 0 },
      dpad: { x: 724, y: 318, width: 144, height: 144 },
      utility: { x: 684, y: 478, width: 224, height: 44 },
    },
    contentGap: 16,
    controlsGap: 32,
    statusTrackHeight: 48,
    safePadding: { top: 16, right: 16, bottom: 16, left: 16 },
  },
] as const satisfies readonly ViewportContract[];

const completedThroughSeven = LEVELS.slice(0, 7);
const STAGE_EIGHT_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: 8,
  completed: completedThroughSeven.map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    completedThroughSeven.map((level) => [level.id, level.optimalMoves]),
  ),
};

async function openStageEight(page: Page): Promise<void> {
  await page.addInitScript(
    ({ progress, storageKey }) => {
      window.localStorage.setItem(storageKey, progress);
    },
    {
      progress: encodeProgress(STAGE_EIGHT_PROGRESS),
      storageKey: PROGRESS_STORAGE_KEY,
    },
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "ステージ8、いまのステージ" })
    .click();
  await expect(page.getByTestId("game-play")).toBeVisible();
  await page
    .locator('[data-transition-direction="forward"]')
    .evaluate(async (element) => {
      await Promise.all(
        element.getAnimations().map((animation) => animation.finished),
      );
    });
  await page.evaluate(() => document.fonts.ready);
}

function expectPixel(
  actual: number,
  expected: number,
  description: string,
): void {
  expect(actual, description).toBeCloseTo(expected, 4);
}

function expectAbsoluteBox(
  actual: Box,
  expected: RelativeBox,
  description: string,
): void {
  expectPixel(actual.x, expected.x, `${description} x`);
  expectPixel(actual.y, expected.y, `${description} y`);
  expectPixel(actual.width, expected.width, `${description} width`);
  expectPixel(actual.height, expected.height, `${description} height`);
}

function expectRelativeBox(
  actual: Box,
  root: Box,
  expected: RelativeBox,
  description: string,
): void {
  expectAbsoluteBox(
    { ...actual, x: actual.x - root.x, y: actual.y - root.y },
    expected,
    description,
  );
}

async function captureContractScreenshot(
  page: Page,
  testInfo: TestInfo,
  contract: ViewportContract,
): Promise<void> {
  await page.screenshot({
    animations: "disabled",
    fullPage: true,
    path: testInfo.outputPath(`stage-08-${contract.name}.png`),
  });
}

for (const contract of VIEWPORT_CONTRACTS) {
  test(`Stage 8 responsive contract: ${contract.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize(contract.viewport);
    await openStageEight(page);

    const rootLocator = page.getByTestId("game-play");
    await expect(rootLocator).toHaveAttribute("data-layout-mode", contract.mode);
    await expect(rootLocator).toHaveAttribute(
      "data-arrangement",
      contract.arrangement,
    );
    await expect(rootLocator).toHaveAttribute(
      "data-pixel-scale",
      String(contract.scale),
    );
    await expect(rootLocator).toHaveAttribute(
      "data-utility-layout",
      contract.utilityLayout,
    );

    const metrics = await rootLocator.evaluate((element) => {
      const root = element as HTMLElement;
      const requireElement = (selector: string): HTMLElement => {
        const match = root.querySelector<HTMLElement>(selector);
        if (match === null) {
          throw new Error(`Missing responsive contract element: ${selector}`);
        }
        return match;
      };
      const box = (target: HTMLElement): Box => {
        const value = target.getBoundingClientRect();
        return {
          x: value.x,
          y: value.y,
          width: value.width,
          height: value.height,
          right: value.right,
          bottom: value.bottom,
        };
      };
      const statusSlot = requireElement('[data-layout-slot="status"]');
      const playScreen = document.querySelector<HTMLElement>(
        '[data-screen="play"]',
      );
      if (playScreen === null) {
        throw new Error("Missing play screen.");
      }
      const statusStyle = window.getComputedStyle(statusSlot);
      const screenStyle = window.getComputedStyle(playScreen);
      const styleRules: string[] = [];
      for (const styleSheet of document.styleSheets) {
        try {
          for (const rule of styleSheet.cssRules) {
            styleRules.push(rule.cssText);
          }
        } catch {
          // Ignore browser-owned or cross-origin stylesheets.
        }
      }
      const stylesheetText = styleRules.join("\n");
      const utility = requireElement(
        '[role="group"][aria-label="ゲーム操作"]',
      );
      const hud = requireElement(
        '[role="group"][aria-label="ゲーム情報"]',
      );

      return {
        root: box(root),
        slotOrder: Array.from(root.children).map((child) =>
          child.getAttribute("data-layout-slot"),
        ),
        elements: {
          board: box(requireElement('[role="img"]')),
          hud: box(hud),
          status: box(statusSlot),
          dpad: box(
            requireElement('[role="group"][aria-label="方向操作"]'),
          ),
          utility: box(utility),
        },
        utilityButtons: Array.from(
          utility.querySelectorAll<HTMLElement>("button"),
          box,
        ),
        hudContent: Array.from(hud.querySelectorAll<HTMLElement>("*"), box),
        controls: Array.from(root.querySelectorAll<HTMLElement>("button"), box),
        statusCount: {
          page: document.querySelectorAll('[role="status"]').length,
          game: root.querySelectorAll('[role="status"]').length,
        },
        statusSlotContent: {
          childElementCount: statusSlot.childElementCount,
          text: statusSlot.textContent?.trim() ?? "",
        },
        liveAnnouncement:
          document
            .querySelector<HTMLElement>('[role="status"][aria-live="polite"]')
            ?.textContent?.trim() ?? "",
        statusSlotStyle: {
          position: statusStyle.position,
          width: statusStyle.width,
          height: statusStyle.height,
          overflow: statusStyle.overflow,
          clip: statusStyle.clip,
        },
        viewport: {
          width: document.documentElement.clientWidth,
          height: document.documentElement.clientHeight,
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
        },
        screen: {
          overflow: screenStyle.overflow,
          paddingTop: Number.parseFloat(screenStyle.paddingTop),
          paddingRight: Number.parseFloat(screenStyle.paddingRight),
          paddingBottom: Number.parseFloat(screenStyle.paddingBottom),
          paddingLeft: Number.parseFloat(screenStyle.paddingLeft),
        },
        safeAreaRules: {
          top: stylesheetText.includes("env(safe-area-inset-top)"),
          right: stylesheetText.includes("env(safe-area-inset-right)"),
          bottom: stylesheetText.includes("env(safe-area-inset-bottom)"),
          left: stylesheetText.includes("env(safe-area-inset-left)"),
        },
      };
    });

    expectAbsoluteBox(metrics.root, contract.root, "game shell");
    expect(metrics.slotOrder).toEqual(["board", "hud", "status", "controls"]);
    expectRelativeBox(
      metrics.elements.board,
      metrics.root,
      contract.elements.board,
      "board",
    );
    expectRelativeBox(
      metrics.elements.hud,
      metrics.root,
      contract.elements.hud,
      "HUD",
    );
    expectRelativeBox(
      metrics.elements.dpad,
      metrics.root,
      contract.elements.dpad,
      "D-pad",
    );
    expectRelativeBox(
      metrics.elements.utility,
      metrics.root,
      contract.elements.utility,
      "utility actions",
    );

    const expectedStatus =
      "status" in contract.elements ? contract.elements.status : undefined;

    if (expectedStatus === undefined) {
      expect(metrics.statusSlotStyle).toEqual({
        position: "absolute",
        width: "1px",
        height: "1px",
        overflow: "hidden",
        clip: "rect(0px, 0px, 0px, 0px)",
      });
      expectPixel(
        metrics.elements.board.y - metrics.elements.hud.bottom,
        contract.contentGap,
        "HUD to board gap",
      );
    } else {
      expectRelativeBox(
        metrics.elements.status,
        metrics.root,
        expectedStatus,
        "empty status row",
      );
      expect(metrics.statusSlotStyle.clip).toBe("auto");
      expectPixel(
        metrics.elements.status.y -
          contract.statusTrackHeight / 2 -
          metrics.elements.hud.bottom,
        contract.contentGap,
        "HUD to empty status row gap",
      );
      expectPixel(
        contract.arrangement === "stacked"
          ? metrics.elements.board.y -
            metrics.elements.status.bottom -
            contract.statusTrackHeight / 2
          : metrics.elements.dpad.y -
            metrics.elements.status.bottom -
            contract.statusTrackHeight / 2,
        contract.contentGap,
        "empty status row to next content gap",
      );
    }

    if (contract.arrangement === "stacked") {
      expectPixel(
        metrics.elements.dpad.y - metrics.elements.board.bottom,
        contract.contentGap,
        "board to controls gap",
      );
      expectPixel(
        metrics.elements.utility.x - metrics.elements.dpad.right,
        contract.controlsGap,
        "D-pad to utility gap",
      );
    } else {
      expectPixel(
        metrics.elements.hud.x - metrics.elements.board.right,
        contract.controlsGap,
        "board to side rail gap",
      );
      expectPixel(
        metrics.elements.utility.y - metrics.elements.dpad.bottom,
        contract.contentGap,
        "D-pad to utility gap",
      );
    }

    expect(metrics.utilityButtons).toHaveLength(4);
    if (contract.utilityLayout === "vertical") {
      const [undo, restart, help, stageSelect] = metrics.utilityButtons;
      if (
        undo === undefined ||
        restart === undefined ||
        help === undefined ||
        stageSelect === undefined
      ) {
        throw new Error("Utility actions must contain four buttons.");
      }
      expectPixel(restart.x - undo.right, 4, "utility first-row gap");
      expectPixel(help.y - undo.bottom, 4, "utility first-column gap");
      expectPixel(
        stageSelect.y - restart.bottom,
        4,
        "utility second-column gap",
      );
      expectPixel(help.x, undo.x, "utility first-column alignment");
      expectPixel(stageSelect.x, restart.x, "utility second-column alignment");
    } else {
      for (let index = 1; index < metrics.utilityButtons.length; index += 1) {
        const previous = metrics.utilityButtons[index - 1];
        const current = metrics.utilityButtons[index];
        if (previous === undefined || current === undefined) {
          throw new Error("Utility actions must contain four buttons.");
        }
        expectPixel(
          current.x - previous.right,
          16,
          `utility button gap ${index}`,
        );
      }
    }

    expect(metrics.controls).toHaveLength(8);
    for (const [index, control] of metrics.controls.entries()) {
      expect(control.width, `control ${index} width`).toBeGreaterThanOrEqual(44);
      expect(control.height, `control ${index} height`).toBeGreaterThanOrEqual(44);
    }

    for (const [index, content] of metrics.hudContent.entries()) {
      expect(content.x, `HUD content ${index} left edge`).toBeGreaterThanOrEqual(
        metrics.elements.hud.x,
      );
      expect(content.y, `HUD content ${index} top edge`).toBeGreaterThanOrEqual(
        metrics.elements.hud.y,
      );
      expect(content.right, `HUD content ${index} right edge`).toBeLessThanOrEqual(
        metrics.elements.hud.right,
      );
      expect(content.bottom, `HUD content ${index} bottom edge`).toBeLessThanOrEqual(
        metrics.elements.hud.bottom,
      );
    }

    const visibleElements = [
      metrics.elements.board,
      metrics.elements.hud,
      metrics.elements.dpad,
      metrics.elements.utility,
      ...(expectedStatus === undefined ? [] : [metrics.elements.status]),
      ...metrics.controls,
    ];
    for (const [index, element] of visibleElements.entries()) {
      expect(element.x, `visible element ${index} left edge`).toBeGreaterThanOrEqual(0);
      expect(element.y, `visible element ${index} top edge`).toBeGreaterThanOrEqual(0);
      expect(element.right, `visible element ${index} right edge`).toBeLessThanOrEqual(
        contract.viewport.width,
      );
      expect(element.bottom, `visible element ${index} bottom edge`).toBeLessThanOrEqual(
        contract.viewport.height,
      );
    }
    expect(metrics.statusCount).toEqual({ page: 1, game: 0 });
    expect(metrics.statusSlotContent).toEqual({
      childElementCount: 0,
      text: "",
    });
    expect(metrics.liveAnnouncement).toContain("ステージ 8 を開始しました");
    expect(metrics.liveAnnouncement).toContain("猫を動かしてください");
    expect(metrics.viewport).toEqual({
      width: contract.viewport.width,
      height: contract.viewport.height,
      scrollWidth: contract.viewport.width,
      scrollHeight: contract.viewport.height,
    });
    expect(metrics.root.x).toBeGreaterThanOrEqual(0);
    expect(metrics.root.y).toBeGreaterThanOrEqual(0);
    expect(metrics.root.right).toBeLessThanOrEqual(contract.viewport.width);
    expect(metrics.root.bottom).toBeLessThanOrEqual(contract.viewport.height);
    expect(metrics.screen).toMatchObject({
      overflow: "auto",
      paddingTop: contract.safePadding.top,
      paddingRight: contract.safePadding.right,
      paddingBottom: contract.safePadding.bottom,
      paddingLeft: contract.safePadding.left,
    });
    expect(metrics.safeAreaRules).toEqual({
      top: true,
      right: true,
      bottom: true,
      left: true,
    });

    await captureContractScreenshot(page, testInfo, contract);
  });
}
