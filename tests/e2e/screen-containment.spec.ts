import { expect, test, type Page } from "@playwright/test";

import { LEVELS, type ProgressV1 } from "../../lib/game";
import { encodeProgress, PROGRESS_STORAGE_KEY } from "../../lib/storage";

const VIEWPORTS = [
  { name: "320x568", width: 320, height: 568 },
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "844x390", width: 844, height: 390 },
  { name: "1280x720", width: 1280, height: 720 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

const completedThroughSeven = LEVELS.slice(0, 7);
const STAGE_SELECT_PROGRESS: ProgressV1 = {
  version: 1,
  highestUnlocked: 8,
  completed: completedThroughSeven.map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    completedThroughSeven.map((level) => [level.id, level.optimalMoves]),
  ),
};

const GAME_CLEAR_PROGRESS: ProgressV1 = {
  version: 1,
  highestUnlocked: LEVELS.length,
  completed: LEVELS.map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    LEVELS.map((level) => [level.id, level.optimalMoves]),
  ),
};

async function replaceProgress(
  page: Page,
  progress: ProgressV1,
): Promise<void> {
  await page.evaluate(
    ({ key, value }) => window.localStorage.setItem(key, value),
    {
      key: PROGRESS_STORAGE_KEY,
      value: encodeProgress(progress),
    },
  );
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
}

async function expectStageGridContained(
  page: Page,
  screenName: "stage-select" | "game-clear",
): Promise<void> {
  const screen = page.locator(`[data-screen="${screenName}"]`);
  const grid = screen.getByRole("group", { name: "ステージ一覧" });
  await expect(grid).toBeVisible();

  const metrics = await grid.evaluate((element) => {
    const box = (target: Element) => {
      const bounds = target.getBoundingClientRect();
      return {
        left: bounds.left,
        right: bounds.right,
        width: bounds.width,
      };
    };
    const screenElement = element.closest<HTMLElement>("[data-screen]");
    if (screenElement === null) {
      throw new Error("Stage grid is missing its screen container.");
    }
    const screenStyle = window.getComputedStyle(screenElement);

    return {
      viewportWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      screen: box(screenElement),
      grid: box(element),
      cards: Array.from(element.querySelectorAll("button"), box),
      padding: {
        top: Number.parseFloat(screenStyle.paddingTop),
        right: Number.parseFloat(screenStyle.paddingRight),
        bottom: Number.parseFloat(screenStyle.paddingBottom),
        left: Number.parseFloat(screenStyle.paddingLeft),
      },
    };
  });

  expect(metrics.cards).toHaveLength(LEVELS.length);
  expect(metrics.scrollWidth).toBe(metrics.viewportWidth);
  expect(metrics.screen.left).toBeGreaterThanOrEqual(0);
  expect(metrics.screen.right).toBeLessThanOrEqual(metrics.viewportWidth);
  expect(metrics.grid.left).toBeGreaterThanOrEqual(0);
  expect(metrics.grid.right).toBeLessThanOrEqual(metrics.viewportWidth);
  expect(Object.values(metrics.padding).every((value) => value > 0)).toBe(true);

  for (const [index, card] of metrics.cards.entries()) {
    expect(card.left, `stage card ${index + 1} left edge`).toBeGreaterThanOrEqual(
      metrics.grid.left,
    );
    expect(card.right, `stage card ${index + 1} right edge`).toBeLessThanOrEqual(
      metrics.grid.right,
    );
    expect(card.left, `stage card ${index + 1} viewport left`).toBeGreaterThanOrEqual(
      0,
    );
    expect(card.right, `stage card ${index + 1} viewport right`).toBeLessThanOrEqual(
      metrics.viewportWidth,
    );
  }
}

for (const viewport of VIEWPORTS) {
  test(`stage grids stay horizontally contained at ${viewport.name}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");

    await replaceProgress(page, STAGE_SELECT_PROGRESS);
    await expect(
      page.getByRole("heading", { name: "ステージをえらぶ" }),
    ).toBeVisible();
    await expectStageGridContained(page, "stage-select");

    if (viewport.width === 390 && viewport.height === 844) {
      await page
        .getByRole("group", { name: "ステージ一覧" })
        .getByRole("button")
        .first()
        .click();
      await expect(page.getByTestId("game-play")).toHaveAttribute(
        "data-pixel-scale",
        "1",
      );
    }

    await replaceProgress(page, GAME_CLEAR_PROGRESS);
    await expect(
      page.getByRole("heading", { name: "ゲームクリア" }),
    ).toBeVisible();
    await expectStageGridContained(page, "game-clear");

    const mobileCopy = page.getByText(
      "全10ステージ クリア！ 遊んでくれてありがとう。",
      { exact: true },
    );
    const desktopCopy = page.getByText(
      "全10ステージ クリア！ 猫とネズミの追いかけっこを遊んでくれてありがとう。",
      { exact: true },
    );
    if (viewport.width < 768) {
      await expect(mobileCopy).toBeVisible();
      await expect(desktopCopy).toBeHidden();
    } else {
      await expect(mobileCopy).toBeHidden();
      await expect(desktopCopy).toBeVisible();
      await expect(
        page.getByText("好きなステージを選んで、自己ベストを更新できます"),
      ).toBeVisible();
    }
    await expect(page.getByRole("status")).toHaveText(
      "猫がネズミを捕まえ、全10ステージをクリアしました。",
    );
  });
}

test("the progress dialog stays inside the safe-area padded modal layer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await replaceProgress(page, STAGE_SELECT_PROGRESS);
  await page.getByRole("button", { name: "進捗をリセット" }).click();

  const dialog = page.getByRole("dialog", { name: "進行をリセット？" });
  await expect(dialog).toBeVisible();
  const metrics = await dialog.evaluate((element) => {
    const dialogBounds = element.getBoundingClientRect();
    const layer = element.parentElement;
    if (layer === null) {
      throw new Error("Dialog is missing its modal layer.");
    }
    const style = window.getComputedStyle(layer);
    return {
      viewport: {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      },
      dialog: {
        left: dialogBounds.left,
        top: dialogBounds.top,
        right: dialogBounds.right,
        bottom: dialogBounds.bottom,
      },
      padding: {
        top: Number.parseFloat(style.paddingTop),
        right: Number.parseFloat(style.paddingRight),
        bottom: Number.parseFloat(style.paddingBottom),
        left: Number.parseFloat(style.paddingLeft),
      },
    };
  });

  expect(metrics.dialog.left).toBeGreaterThanOrEqual(metrics.padding.left);
  expect(metrics.dialog.top).toBeGreaterThanOrEqual(metrics.padding.top);
  expect(metrics.dialog.right).toBeLessThanOrEqual(
    metrics.viewport.width - metrics.padding.right,
  );
  expect(metrics.dialog.bottom).toBeLessThanOrEqual(
    metrics.viewport.height - metrics.padding.bottom,
  );
});

test("a tall help dialog starts inside the landscape safe area and remains scrollable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  await page.getByRole("button", { name: "遊び方" }).click();

  const dialog = page.getByRole("dialog", { name: "あそびかた" });
  await expect(dialog).toBeVisible();
  const metrics = await dialog.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const layer = element.parentElement;
    if (layer === null) {
      throw new Error("Dialog is missing its modal layer.");
    }
    const style = window.getComputedStyle(layer);
    return {
      dialog: {
        left: bounds.left,
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom,
      },
      layer: {
        clientWidth: layer.clientWidth,
        clientHeight: layer.clientHeight,
        scrollHeight: layer.scrollHeight,
      },
      padding: {
        top: Number.parseFloat(style.paddingTop),
        right: Number.parseFloat(style.paddingRight),
        left: Number.parseFloat(style.paddingLeft),
      },
    };
  });

  expect(metrics.dialog.left).toBeGreaterThanOrEqual(metrics.padding.left);
  expect(metrics.dialog.top).toBeGreaterThanOrEqual(metrics.padding.top);
  expect(metrics.dialog.right).toBeLessThanOrEqual(
    metrics.layer.clientWidth - metrics.padding.right,
  );
  expect(metrics.dialog.bottom).toBeGreaterThan(metrics.layer.clientHeight);
  expect(metrics.layer.scrollHeight).toBeGreaterThan(metrics.layer.clientHeight);

  const closeButton = dialog.getByRole("button", { name: "とじる" });
  await closeButton.scrollIntoViewIfNeeded();
  await expect(closeButton).toBeVisible();
  await closeButton.click();
  await expect(dialog).toHaveCount(0);
});
