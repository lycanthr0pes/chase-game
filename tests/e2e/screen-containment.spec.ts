import { expect, test, type Locator, type Page } from "@playwright/test";

import { LEVELS, type ProgressV2 } from "../../lib/game";
import { encodeProgress, PROGRESS_STORAGE_KEY } from "../../lib/storage";
import {
  CAT_HOOD_FRAME_CONTRACT,
  CAT_HOOD_GEOMETRY,
  PIXEL_ASSET_MANIFEST,
  type CatHoodVariant,
} from "../../lib/visual";
import {
  CANONICAL_LEVEL_FIXTURES,
  directionsFromQa,
} from "../fixtures/canonical-levels";

const VIEWPORTS = [
  { name: "320x568", width: 320, height: 568 },
  { name: "390x844", width: 390, height: 844 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "844x390", width: 844, height: 390 },
  { name: "1280x720", width: 1280, height: 720 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

const SCREEN_HOOD_VARIANT = {
  loading: "standard",
  title: "standard",
  "stage-select": "tall",
  "game-clear": "tall",
} as const satisfies Record<string, CatHoodVariant>;
const CAT_HOOD_TRANSPARENT_SIDE_MARGIN = 16;
const CAT_HOOD_RESULT_OVERLAP = 4;

const completedThroughSeven = LEVELS.slice(0, 7);
const STAGE_SELECT_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: 8,
  completed: completedThroughSeven.map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    completedThroughSeven.map((level) => [level.id, level.optimalMoves]),
  ),
};

const GAME_CLEAR_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: LEVELS.length,
  completed: LEVELS.map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    LEVELS.map((level) => [level.id, level.optimalMoves]),
  ),
};

async function replaceProgress(
  page: Page,
  progress: ProgressV2,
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

async function expectCatHoodWrapsPanel(
  page: Page,
  screenName: "loading" | "title" | "stage-select" | "game-clear",
): Promise<void> {
  const decor = page.locator(
    `[data-screen="${screenName}"] [data-cat-hood-decor="true"]`,
  );
  await expectCatHoodWrapsHost(
    decor,
    screenName,
    SCREEN_HOOD_VARIANT[screenName],
  );
}

async function expectCatHoodWrapsHost(
  decor: Locator,
  label: string,
  variant: CatHoodVariant,
): Promise<void> {
  const asset = PIXEL_ASSET_MANIFEST.decorations.catHood[variant];
  await expect(decor).toHaveCount(1);
  await expect(decor).toBeVisible();
  await expect(decor).toHaveAttribute("aria-hidden", "true");
  await expect(decor).toHaveAttribute("data-variant", variant);
  await expect(decor).toHaveAttribute("data-figma-node-id", asset.figmaNodeId);
  await expect(decor).toHaveAttribute(
    "data-nine-slice",
    `${asset.slice.top} ${asset.slice.right} ${asset.slice.bottom} ${asset.slice.left}`,
  );
  await expect(decor).toHaveAttribute(
    "data-outset",
    `${asset.outset.top} ${asset.outset.right} ${asset.outset.bottom} ${asset.outset.left}`,
  );

  const metrics = await decor.evaluate((element) => {
    const box = (target: Element) => {
      const bounds = target.getBoundingClientRect();
      return {
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom,
        left: bounds.left,
        width: bounds.width,
        height: bounds.height,
      };
    };
    const host = element.parentElement;
    if (host === null) {
      throw new Error("Cat hood is missing its host panel.");
    }
    const modalLayer = host.matches('[role="dialog"]')
      ? host.parentElement
      : null;
    const verticalScrollContainer = modalLayer ?? document.documentElement;
    const style = window.getComputedStyle(element);

    return {
      scale: Number(element.getAttribute("data-scale")),
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: document.documentElement.clientHeight,
      scrollWidth: document.documentElement.scrollWidth,
      verticalScroll: {
        kind: modalLayer === null ? "document" : "modal",
        top: verticalScrollContainer.getBoundingClientRect().top,
        clientHeight: verticalScrollContainer.clientHeight,
        scrollHeight: verticalScrollContainer.scrollHeight,
        scrollTop: verticalScrollContainer.scrollTop,
      },
      host: box(host),
      decor: box(element),
      childElementCount: element.childElementCount,
      style: {
        borderTopWidth: Number.parseFloat(style.borderTopWidth),
        borderRightWidth: Number.parseFloat(style.borderRightWidth),
        borderBottomWidth: Number.parseFloat(style.borderBottomWidth),
        borderLeftWidth: Number.parseFloat(style.borderLeftWidth),
        borderImageSource: style.borderImageSource,
        imageRendering: style.imageRendering,
        transform: style.transform,
      },
    };
  });

  expect(CAT_HOOD_FRAME_CONTRACT.scales).toContain(metrics.scale);
  expect(CAT_HOOD_FRAME_CONTRACT.assets[variant]).toEqual(asset);
  expect(CAT_HOOD_GEOMETRY[variant]).toEqual({
    slice: asset.slice,
    outset: asset.outset,
    contentInset: asset.contentInset,
  });
  expect(metrics.scrollWidth).toBe(metrics.viewportWidth);
  expect(metrics.childElementCount, `${label} must be one coherent image`).toBe(0);
  expect(metrics.style.borderImageSource).toContain(asset.path);
  expect(metrics.style.imageRendering).toBe("pixelated");
  expect(metrics.style.transform).toBe("none");

  const compactSideOutset = metrics.viewportWidth <= 359 ? 64 : null;
  const actualOutset = {
    top: asset.outset.top * metrics.scale,
    right: (compactSideOutset ?? asset.outset.right) * metrics.scale,
    bottom: asset.outset.bottom * metrics.scale,
    left: (compactSideOutset ?? asset.outset.left) * metrics.scale,
  };
  const overlap = variant === "result"
    ? CAT_HOOD_RESULT_OVERLAP * metrics.scale
    : 0;
  expect(metrics.style).toMatchObject({
    borderTopWidth: actualOutset.top,
    borderRightWidth: actualOutset.right,
    borderBottomWidth: actualOutset.bottom,
    borderLeftWidth: actualOutset.left,
  });

  expect(metrics.decor, `${label} hood wraps its host`).toEqual({
    top: metrics.host.top - actualOutset.top + overlap,
    right: metrics.host.right + actualOutset.right - overlap,
    bottom: metrics.host.bottom + actualOutset.bottom - overlap,
    left: metrics.host.left - actualOutset.left + overlap,
    width:
      metrics.host.width + actualOutset.left + actualOutset.right - 2 * overlap,
    height:
      metrics.host.height + actualOutset.top + actualOutset.bottom - 2 * overlap,
  });
  const transparentOpening = {
    top: metrics.decor.top + actualOutset.top,
    right: metrics.decor.right - actualOutset.right,
    bottom: metrics.decor.bottom - actualOutset.bottom,
    left: metrics.decor.left + actualOutset.left,
    width: metrics.decor.width - actualOutset.left - actualOutset.right,
    height: metrics.decor.height - actualOutset.top - actualOutset.bottom,
  };
  expect(
    transparentOpening,
    `${label} decor opening overlaps the host edge`,
  ).toEqual({
    top: metrics.host.top + overlap,
    right: metrics.host.right - overlap,
    bottom: metrics.host.bottom - overlap,
    left: metrics.host.left + overlap,
    width: metrics.host.width - 2 * overlap,
    height: metrics.host.height - 2 * overlap,
  });

  expect(
    metrics.decor.left
      + CAT_HOOD_TRANSPARENT_SIDE_MARGIN * metrics.scale,
    `${label} opaque art left viewport containment`,
  ).toBeGreaterThanOrEqual(0);
  expect(
    metrics.decor.right
      - CAT_HOOD_TRANSPARENT_SIDE_MARGIN * metrics.scale,
    `${label} opaque art right viewport containment`,
  ).toBeLessThanOrEqual(metrics.viewportWidth);
  expect(metrics.decor.top, `${label} top scroll-container containment`).toBeGreaterThanOrEqual(
    metrics.verticalScroll.top - metrics.verticalScroll.scrollTop,
  );
  expect(metrics.decor.bottom, `${label} bottom scroll-container containment`).toBeLessThanOrEqual(
    metrics.verticalScroll.top
      - metrics.verticalScroll.scrollTop
      + metrics.verticalScroll.scrollHeight,
  );
  expect(metrics.viewportHeight).toBeGreaterThan(0);

  if (
    metrics.verticalScroll.kind === "modal"
    && metrics.viewportWidth === 844
    && metrics.viewportHeight === 390
  ) {
    const bottomScroll = await decor.evaluate((element) => {
      const dialog = element.parentElement;
      const modalLayer = dialog?.parentElement;
      if (modalLayer === null || modalLayer === undefined) {
        throw new Error("Cat hood dialog is missing its modal layer.");
      }
      const maximumScrollTop = modalLayer.scrollHeight - modalLayer.clientHeight;
      modalLayer.scrollTop = maximumScrollTop;
      const hood = element.getBoundingClientRect();
      const result = {
        actualScrollTop: modalLayer.scrollTop,
        maximumScrollTop,
        hoodBottom: hood.bottom,
        layerBottom: modalLayer.getBoundingClientRect().bottom,
      };
      modalLayer.scrollTop = 0;
      return result;
    });
    expect(bottomScroll.maximumScrollTop).toBeGreaterThan(0);
    expect(bottomScroll.actualScrollTop).toBe(bottomScroll.maximumScrollTop);
    expect(bottomScroll.hoodBottom).toBeLessThanOrEqual(
      bottomScroll.layerBottom,
    );
  }

  for (const value of [
    ...Object.values(metrics.host),
    ...Object.values(metrics.decor),
    metrics.style.borderTopWidth,
    metrics.style.borderRightWidth,
    metrics.style.borderBottomWidth,
    metrics.style.borderLeftWidth,
  ]) {
    expect(Number.isInteger(value)).toBe(true);
  }
}

for (const viewport of VIEWPORTS) {
  test(`decorated shells and stage grids stay contained at ${viewport.name}`, async ({
    page,
  }) => {
    const loadingPage = await page.context().newPage();
    try {
      await loadingPage.setViewportSize(viewport);
      await loadingPage.route("**/*", (route) =>
        route.request().resourceType() === "script"
          ? route.abort()
          : route.continue(),
      );
      await loadingPage.goto("/", { waitUntil: "domcontentloaded" });
      await expect(
        loadingPage.locator('[data-screen="loading"]'),
      ).toBeVisible();
      await expectCatHoodWrapsPanel(loadingPage, "loading");
    } finally {
      await loadingPage.close();
    }

    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
    ).toBeVisible();
    await expectCatHoodWrapsPanel(page, "title");

    await page.getByRole("button", { name: "ゲームを始める" }).click();
    for (const direction of directionsFromQa(
      CANONICAL_LEVEL_FIXTURES[0].qaInput,
    )) {
      await page.keyboard.press(
        {
          up: "ArrowUp",
          right: "ArrowRight",
          down: "ArrowDown",
          left: "ArrowLeft",
        }[direction],
      );
    }
    const stageClearDialog = page.getByRole("dialog", {
      name: "ステージクリア",
    });
    await expect(stageClearDialog).toBeVisible();
    await expectCatHoodWrapsHost(
      stageClearDialog.locator('[data-cat-hood-decor="true"]'),
      "stage-clear",
      "result",
    );

    await replaceProgress(page, STAGE_SELECT_PROGRESS);
    await expect(
      page.getByRole("heading", { name: "ステージをえらぶ" }),
    ).toBeVisible();
    await expectStageGridContained(page, "stage-select");
    await expectCatHoodWrapsPanel(page, "stage-select");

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
    await expectCatHoodWrapsPanel(page, "game-clear");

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

  const closeButton = dialog.getByRole("button", { name: "閉じる" });
  await expect(closeButton).toBeVisible();
  await closeButton.click();
  await expect(dialog).toHaveCount(0);
});
