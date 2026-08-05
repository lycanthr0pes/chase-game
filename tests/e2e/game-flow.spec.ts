import { expect, test, type Page } from "@playwright/test";

import { LEVELS, type ProgressV2 } from "../../lib/game";
import {
  createInitialProgress,
  encodeProgress,
  PROGRESS_STORAGE_KEY,
} from "../../lib/storage";
import { CANONICAL_LEVEL_FIXTURES } from "../fixtures/canonical-levels";

type DirectionCode = "U" | "R" | "D" | "L";
type ScreenTransitionDirection = "forward" | "backward";

const STAGE_ONE_SOLUTION = CANONICAL_LEVEL_FIXTURES[0].qaInput;
const STAGE_TEN_SOLUTION = CANONICAL_LEVEL_FIXTURES[9].qaInput;

const DIRECTION_BUTTON_NAMES = {
  U: "上へ移動",
  R: "右へ移動",
  D: "下へ移動",
  L: "左へ移動",
} as const satisfies Record<DirectionCode, string>;

const DIRECTION_KEYS = {
  U: "ArrowUp",
  R: "ArrowRight",
  D: "ArrowDown",
  L: "ArrowLeft",
} as const satisfies Record<DirectionCode, string>;

function playRoot(page: Page) {
  return page.getByTestId("game-play");
}

function moveButton(page: Page, direction: DirectionCode) {
  return page.getByRole("button", {
    name: DIRECTION_BUTTON_NAMES[direction],
  });
}

function moveMetric(page: Page) {
  return playRoot(page)
    .getByRole("group", { name: "ゲーム情報" })
    .getByText("手数", { exact: true })
    .locator("..");
}

async function expectMoveCount(page: Page, moves: number): Promise<void> {
  await expect(moveMetric(page)).toHaveText(
    new RegExp(`^手数\\s*${moves}$`),
  );
}

async function expectIdlePlay(page: Page, stage: number): Promise<void> {
  await expect(
    page.getByRole("heading", { name: `ステージ ${stage}` }),
  ).toBeVisible();
  await expect(playRoot(page)).toHaveAttribute(
    "data-stage-index",
    String(stage - 1),
  );
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "idle",
  );
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false");
}

async function completeAnimatedMove(
  page: Page,
  direction: DirectionCode,
): Promise<void> {
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false");
  await moveButton(page, direction).click();
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "true");
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false", {
    timeout: 5_000,
  });
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "idle",
  );
}

async function completeAnimatedKeyboardMove(
  page: Page,
  key: string,
): Promise<void> {
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false");
  await page.keyboard.press(key);
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "true");
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false", {
    timeout: 5_000,
  });
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "idle",
  );
}

async function clickFinalMoveAndSnapshot(
  page: Page,
  direction: DirectionCode,
): Promise<{ hasDialog: boolean; rawProgress: string | null }> {
  await expect(moveButton(page, direction)).toBeEnabled();

  return moveButton(page, direction).evaluate(
    (element, storageKey) => {
      (element as HTMLButtonElement).click();

      return {
        hasDialog: document.querySelector('[role="dialog"]') !== null,
        rawProgress: window.localStorage.getItem(storageKey),
      };
    },
    PROGRESS_STORAGE_KEY,
  );
}

async function readProgress(page: Page): Promise<ProgressV2 | null> {
  return page.evaluate((storageKey) => {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) {
      return null;
    }

    try {
      return JSON.parse(raw) as ProgressV2;
    } catch {
      return null;
    }
  }, PROGRESS_STORAGE_KEY);
}

async function seedRawProgress(page: Page, rawProgress: string): Promise<void> {
  await page.addInitScript(
    ({ raw, storageKey }) => {
      if (window.localStorage.getItem(storageKey) === null) {
        window.localStorage.setItem(storageKey, raw);
      }
    },
    { raw: rawProgress, storageKey: PROGRESS_STORAGE_KEY },
  );
}

async function seedProgress(page: Page, progress: ProgressV2): Promise<void> {
  await seedRawProgress(page, encodeProgress(progress));
}

async function solveStageOneThroughFinalMove(page: Page): Promise<void> {
  for (const direction of STAGE_ONE_SOLUTION.slice(0, -1)) {
    await completeAnimatedMove(page, direction as DirectionCode);
  }
  await moveButton(page, STAGE_ONE_SOLUTION.at(-1) as DirectionCode).click();
  await expect(
    page.getByRole("dialog", { name: "ステージクリア" }),
  ).toBeVisible({ timeout: 5_000 });
}

function incomingTransition(
  page: Page,
  direction: ScreenTransitionDirection,
) {
  return page.locator(
    `[data-transition-layer="incoming"][data-transition-direction="${direction}"]`,
  );
}

function currentIncomingTransition(page: Page) {
  return page.locator('[data-transition-layer="incoming"]');
}

function outgoingTransition(
  page: Page,
  direction: ScreenTransitionDirection,
) {
  return page.locator(
    `[data-transition-layer="outgoing"][data-transition-exit-direction="${direction}"]`,
  );
}

async function sampleScreenTransition(
  page: Page,
  direction: ScreenTransitionDirection,
  currentTime: number,
) {
  return page.evaluate(
    ({ direction: evaluatedDirection, time }) => {
      const incoming = document.querySelector<HTMLElement>(
        `[data-transition-layer="incoming"][data-transition-direction="${evaluatedDirection}"]`,
      );
      const outgoing = document.querySelector<HTMLElement>(
        `[data-transition-layer="outgoing"][data-transition-exit-direction="${evaluatedDirection}"]`,
      );
      const appRoot = document.querySelector<HTMLElement>(
        "[data-testid='app-root']",
      );
      const incomingScreen = incoming?.querySelector<HTMLElement>("[data-screen]");
      const outgoingScreen = outgoing?.firstElementChild;
      if (
        incoming === null ||
        outgoing === null ||
        appRoot === null ||
        !(incomingScreen instanceof HTMLElement) ||
        !(outgoingScreen instanceof HTMLElement)
      ) {
        throw new Error("Complete incoming and outgoing transition layers are required.");
      }

      const incomingAnimation = incoming.getAnimations()[0];
      const outgoingAnimation = outgoing.getAnimations()[0];
      if (incomingAnimation === undefined || outgoingAnimation === undefined) {
        throw new Error("Both transition layers must expose an animation.");
      }
      for (const animation of [incomingAnimation, outgoingAnimation]) {
        animation.pause();
        animation.currentTime = time;
      }

      const readLayer = (element: HTMLElement, screen: HTMLElement) => {
        const box = element.getBoundingClientRect();
        const screenBox = screen.getBoundingClientRect();
        const style = getComputedStyle(element);
        const screenStyle = getComputedStyle(screen);
        return {
          animationCount: element.getAnimations().length,
          animationDuration: style.animationDuration,
          animationFillMode: style.animationFillMode,
          animationTimingFunction: style.animationTimingFunction,
          left: box.left,
          right: box.right,
          screenLeft: screenBox.left,
          screenBackgroundColor: screenStyle.backgroundColor,
          screenBackgroundImage: screenStyle.backgroundImage,
          transform: style.transform,
        };
      };

      const rootBox = appRoot.getBoundingClientRect();
      const rootStyle = getComputedStyle(appRoot);
      return {
        incoming: readLayer(incoming, incomingScreen),
        outgoing: {
          ...readLayer(outgoing, outgoingScreen),
          ariaHidden: outgoing.getAttribute("aria-hidden"),
          inert: outgoing.inert,
          inertAttribute: outgoing.hasAttribute("inert"),
          pointerEvents: getComputedStyle(outgoing).pointerEvents,
        },
        root: {
          backgroundImage: rootStyle.backgroundImage,
          backgroundPosition: rootStyle.backgroundPosition,
          left: rootBox.left,
          right: rootBox.right,
          transform: rootStyle.transform,
        },
        horizontalOverflow: Math.max(
          document.body.scrollWidth,
          document.documentElement.scrollWidth,
        ),
        viewportWidth: window.innerWidth,
      };
    },
    { direction, time: currentTime },
  );
}

async function finishScreenTransition(page: Page): Promise<void> {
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
      animations.map((animation) =>
        animation.finished.catch(() => undefined),
      ),
    );
  });
}

test("HUDはステージと手数を上下2段に分けて数値を強調する", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expectIdlePlay(page, 1);

  const readHud = () =>
    page
      .getByRole("group", { name: "ゲーム情報" })
      .evaluate((hud) => {
        const metric = (kind: "stage" | "moves") => {
          const root = hud.querySelector<HTMLElement>(
            `[data-metric="${kind}"]`,
          );
          const label = root?.firstElementChild;
          const value = root?.lastElementChild;
          if (
            root === null ||
            !(label instanceof HTMLElement) ||
            !(value instanceof HTMLElement)
          ) {
            throw new Error(`Missing ${kind} HUD metric.`);
          }
          const box = root.getBoundingClientRect();
          return {
            top: box.top,
            bottom: box.bottom,
            labelSize: getComputedStyle(label).fontSize,
            valueSize: getComputedStyle(value).fontSize,
            valueWeight: getComputedStyle(value).fontWeight,
            accentWidth: getComputedStyle(root, "::before").width,
          };
        };

        return {
          layout: hud.getAttribute("data-layout"),
          stage: metric("stage"),
          moves: metric("moves"),
        };
      });

  const desktop = await readHud();
  expect(desktop.layout).toBe("stacked");
  expect(desktop.stage.bottom).toBeLessThan(desktop.moves.top);
  expect(desktop.stage.labelSize).toBe("16px");
  expect(desktop.stage.valueSize).toBe("24px");
  expect(desktop.moves.valueWeight).toBe("400");
  expect(desktop.moves.accentWidth).toBe("4px");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(playRoot(page)).toHaveAttribute("data-layout-mode", "mobile");
  const mobile = await readHud();
  expect(mobile.layout).toBe("horizontal");
  expect(mobile.stage.bottom).toBeLessThanOrEqual(mobile.moves.top);
  expect(mobile.moves.valueSize).toBe("20px");
  expect(mobile.moves.valueWeight).toBe("400");
});

test("背景を固定したまま現画面と次画面が反対方向へ同期しreduced motionでは即時表示する", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ゲームを始める" }).click();

  const forwardIncoming = incomingTransition(page, "forward");
  const forwardOutgoing = outgoingTransition(page, "forward");
  await expect(forwardIncoming).toHaveCount(1);
  await expect(forwardOutgoing).toHaveCount(1);

  const forwardStart = await sampleScreenTransition(page, "forward", 0);
  expect(forwardStart.incoming).toMatchObject({
    animationCount: 1,
    animationDuration: "0.24s",
    animationTimingFunction: "steps(12)",
    left: forwardStart.viewportWidth,
    right: forwardStart.viewportWidth * 2,
    screenLeft: forwardStart.viewportWidth,
  });
  expect(forwardStart.outgoing).toMatchObject({
    animationCount: 1,
    animationDuration: "0.24s",
    animationFillMode: "forwards",
    animationTimingFunction: "steps(12)",
    ariaHidden: "true",
    inert: true,
    inertAttribute: true,
    left: 0,
    right: forwardStart.viewportWidth,
    screenLeft: 0,
  });
  expect(forwardStart.outgoing.pointerEvents).toBe("none");
  expect(forwardStart.incoming.screenBackgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(forwardStart.incoming.screenBackgroundImage).toBe("none");
  expect(forwardStart.outgoing.screenBackgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(forwardStart.outgoing.screenBackgroundImage).toBe("none");

  const forwardMiddle = await sampleScreenTransition(page, "forward", 120);
  expect(forwardMiddle.incoming.left).toBeGreaterThan(0);
  expect(forwardMiddle.incoming.left).toBeLessThan(forwardMiddle.viewportWidth);
  expect(forwardMiddle.outgoing.left).toBeLessThan(0);
  expect(forwardMiddle.outgoing.left).toBeGreaterThan(
    -forwardMiddle.viewportWidth,
  );
  expect(
    forwardMiddle.incoming.left - forwardMiddle.outgoing.left,
  ).toBeCloseTo(forwardMiddle.viewportWidth, 4);
  expect(forwardMiddle.incoming.transform).not.toBe("none");
  expect(forwardMiddle.outgoing.transform).not.toBe("none");
  expect(forwardMiddle.root).toEqual(forwardStart.root);
  expect(forwardMiddle.root).toMatchObject({
    left: 0,
    right: forwardMiddle.viewportWidth,
    transform: "none",
    backgroundPosition: "0px 0px",
  });
  expect(forwardMiddle.root.backgroundImage).not.toBe("none");
  expect(forwardMiddle.horizontalOverflow).toBeLessThanOrEqual(
    forwardMiddle.viewportWidth,
  );

  const forwardEndBeforeCleanup = await sampleScreenTransition(
    page,
    "forward",
    240,
  );
  expect(forwardEndBeforeCleanup.incoming.left).toBe(0);
  expect(forwardEndBeforeCleanup.outgoing.left).toBe(
    -forwardEndBeforeCleanup.viewportWidth,
  );

  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "ステージ 1" }),
  ).toBeFocused();
  await expect(page.getByRole("status")).toHaveCount(1);
  await expect(
    forwardOutgoing.getByRole("button", { name: "ゲームを始める" }),
  ).toHaveCount(0);

  await finishScreenTransition(page);
  await expect(forwardOutgoing).toHaveCount(0);
  await expect(currentIncomingTransition(page)).toHaveAttribute(
    "data-transition-direction",
    "none",
  );
  await expect(currentIncomingTransition(page)).toHaveCSS("transform", "none");
  expect((await currentIncomingTransition(page).boundingBox())?.x).toBe(0);

  await page
    .getByRole("button", { name: "ステージ選択へ戻る" })
    .click();
  const backwardIncoming = incomingTransition(page, "backward");
  const backwardOutgoing = outgoingTransition(page, "backward");
  await expect(backwardIncoming).toHaveCount(1);
  await expect(backwardOutgoing).toHaveCount(1);

  const backwardStart = await sampleScreenTransition(page, "backward", 0);
  expect(backwardStart.incoming).toMatchObject({
    animationCount: 1,
    animationDuration: "0.24s",
    animationTimingFunction: "steps(12)",
    left: -backwardStart.viewportWidth,
    right: 0,
    screenLeft: -backwardStart.viewportWidth,
  });
  expect(backwardStart.outgoing).toMatchObject({
    animationCount: 1,
    animationDuration: "0.24s",
    animationFillMode: "forwards",
    animationTimingFunction: "steps(12)",
    ariaHidden: "true",
    inert: true,
    inertAttribute: true,
    left: 0,
    right: backwardStart.viewportWidth,
    screenLeft: 0,
  });
  expect(backwardStart.outgoing.pointerEvents).toBe("none");

  const backwardMiddle = await sampleScreenTransition(page, "backward", 120);
  expect(backwardMiddle.incoming.left).toBeLessThan(0);
  expect(backwardMiddle.incoming.left).toBeGreaterThan(
    -backwardMiddle.viewportWidth,
  );
  expect(backwardMiddle.outgoing.left).toBeGreaterThan(0);
  expect(backwardMiddle.outgoing.left).toBeLessThan(
    backwardMiddle.viewportWidth,
  );
  expect(
    backwardMiddle.outgoing.left - backwardMiddle.incoming.left,
  ).toBeCloseTo(backwardMiddle.viewportWidth, 4);
  expect(backwardMiddle.incoming.transform).not.toBe("none");
  expect(backwardMiddle.outgoing.transform).not.toBe("none");
  expect(backwardMiddle.root).toEqual(backwardStart.root);
  expect(backwardMiddle.root).toMatchObject({
    left: 0,
    right: backwardMiddle.viewportWidth,
    transform: "none",
    backgroundPosition: "0px 0px",
  });
  expect(backwardMiddle.root.backgroundImage).not.toBe("none");
  expect(backwardMiddle.horizontalOverflow).toBeLessThanOrEqual(
    backwardMiddle.viewportWidth,
  );

  const backwardEndBeforeCleanup = await sampleScreenTransition(
    page,
    "backward",
    240,
  );
  expect(backwardEndBeforeCleanup.incoming.left).toBe(0);
  expect(backwardEndBeforeCleanup.outgoing.left).toBe(
    backwardEndBeforeCleanup.viewportWidth,
  );

  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "ステージをえらぶ" }),
  ).toBeFocused();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(
    backwardOutgoing.getByRole("button", { name: "右へ移動" }),
  ).toHaveCount(0);

  await finishScreenTransition(page);
  await expect(backwardOutgoing).toHaveCount(0);
  await expect(currentIncomingTransition(page)).toHaveAttribute(
    "data-transition-direction",
    "none",
  );
  await expect(currentIncomingTransition(page)).toHaveCSS("transform", "none");
  expect((await currentIncomingTransition(page).boundingBox())?.x).toBe(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      ),
    )
    .toBe(true);
  await page
    .getByRole("button", { name: "ステージ1、いまのステージ" })
    .click();
  const reduced = currentIncomingTransition(page);
  await expect(reduced).toHaveCount(1);
  await expect(reduced).toHaveAttribute("data-transition-direction", "none");
  await expect(outgoingTransition(page, "forward")).toHaveCount(0);
  const reducedState = await reduced.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const appRoot = element.closest<HTMLElement>("[data-testid='app-root']");
    if (appRoot === null) {
      throw new Error("Reduced-motion screen must remain inside app root.");
    }
    const rootBox = appRoot.getBoundingClientRect();
    const rootStyle = getComputedStyle(appRoot);
    return {
      animationCount: element.getAnimations().length,
      left: box.left,
      rootBackgroundImage: rootStyle.backgroundImage,
      rootBackgroundPosition: rootStyle.backgroundPosition,
      rootLeft: rootBox.left,
      rootTransform: rootStyle.transform,
    };
  });
  expect(reducedState).toMatchObject({
    animationCount: 0,
    left: 0,
    rootBackgroundPosition: "0px 0px",
    rootLeft: 0,
    rootTransform: "none",
  });
  expect(reducedState.rootBackgroundImage).not.toBe("none");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("status")).toHaveCount(1);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(reduced).toHaveAttribute("data-transition-direction", "none");
  await expect(reduced).toHaveCSS("transform", "none");
  await expect(outgoingTransition(page, "forward")).toHaveCount(0);
});

test("プレイ途中からステージ選択へ戻ると途中状態を破棄して進捗を保存しない", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expectIdlePlay(page, 1);

  const initialProgress = createInitialProgress();
  expect(await readProgress(page)).toEqual(initialProgress);
  const stageSelect = page.getByRole("button", {
    name: "ステージ選択へ戻る",
  });
  await expect(stageSelect).toBeEnabled();

  await moveButton(page, STAGE_ONE_SOLUTION[0] as DirectionCode).click();
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "true");
  await expect(stageSelect).toBeDisabled();
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false", {
    timeout: 5_000,
  });
  await expect(stageSelect).toBeEnabled();
  await expectMoveCount(page, 1);

  await stageSelect.click();
  await expect(
    page.getByRole("heading", { name: "ステージをえらぶ" }),
  ).toBeVisible();
  expect(await readProgress(page)).toEqual(initialProgress);

  await page
    .getByRole("button", { name: "ステージ1、いまのステージ" })
    .click();
  await expectIdlePlay(page, 1);
  await expectMoveCount(page, 0);
  expect(await readProgress(page)).toEqual(initialProgress);
});

test("初回Stage 1を即時保存し、演出後に解放・再挑戦・再読込を復元する", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expectIdlePlay(page, 1);

  for (const direction of STAGE_ONE_SOLUTION.slice(0, -1)) {
    await completeAnimatedMove(page, direction as DirectionCode);
  }
  const finalMove = await clickFinalMoveAndSnapshot(
    page,
    STAGE_ONE_SOLUTION.at(-1) as DirectionCode,
  );
  const stageOneProgress: ProgressV2 = {
    version: 2,
    highestUnlocked: 2,
    completed: ["stage-01"],
    bestMovesByStage: { "stage-01": 8 },
  };

  expect(finalMove.hasDialog).toBe(false);
  expect(JSON.parse(finalMove.rawProgress ?? "null")).toEqual(stageOneProgress);
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "captured",
    { timeout: 5_000 },
  );
  const firstResult = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(firstResult).toBeVisible();
  await expect(
    firstResult.getByRole("group", {
      name: "今回8手、自己ベスト8手、ベスト更新",
    }),
  ).toBeVisible();

  await firstResult.getByRole("button", { name: "もう一度" }).click();
  await expect(firstResult).toHaveCount(0);
  await expectIdlePlay(page, 1);
  await expectMoveCount(page, 0);

  await solveStageOneThroughFinalMove(page);
  const replayResult = page.getByRole("dialog", { name: "ステージクリア" });
  await replayResult.getByRole("button", { name: "ステージ選択" }).click();

  await expect(
    page.getByRole("heading", { name: "ステージをえらぶ" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "ステージ1、クリア済み、ベスト8手",
    }),
  ).toBeEnabled();
  const stageTwo = page.getByRole("button", {
    name: "ステージ2、いまのステージ",
  });
  await expect(stageTwo).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "ステージ3、ロック中" }),
  ).toBeDisabled();

  await stageTwo.click();
  await expectIdlePlay(page, 2);
  await completeAnimatedMove(page, "R");
  await expectMoveCount(page, 1);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "ステージをえらぶ" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "続きから" })).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "ステージ1、クリア済み、ベスト8手",
    }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "ステージ2、いまのステージ" }),
  ).toBeEnabled();
  expect(await readProgress(page)).toEqual(stageOneProgress);
});

test("Arrow／WASD入力、Undo、Restartは有効ターン単位で動作する", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expectIdlePlay(page, 1);

  await completeAnimatedKeyboardMove(page, "ArrowRight");
  await expectMoveCount(page, 1);
  await completeAnimatedKeyboardMove(page, "d");
  await expectMoveCount(page, 2);

  await page.getByRole("button", { name: "1手戻す" }).click();
  await expectMoveCount(page, 1);
  await expect(page.getByRole("status")).toContainText("1手戻しました");

  await completeAnimatedKeyboardMove(page, "d");
  await expectMoveCount(page, 2);
  await page.getByRole("button", { name: "最初からやり直す" }).click();
  await expectMoveCount(page, 0);
  await expect(page.getByRole("status")).toContainText(
    "最初からやり直しました",
  );
  expect(await readProgress(page)).toEqual(createInitialProgress());
});

test("破損したlocalStorageを既定進捗へ修復する", async ({ page }) => {
  await seedRawProgress(page, "{broken-json");
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();
  await expect.poll(() => readProgress(page)).toEqual(createInitialProgress());
  await expect(page.getByTestId("save-failure-notice")).toHaveCount(0);

  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expectIdlePlay(page, 1);
});

test("保存不能でもメモリ内でStage 1を完了してStage 2へ進める", async ({
  page,
}) => {
  const initialProgress = createInitialProgress();
  await page.addInitScript(
    ({ encodedProgress, storageKey }) => {
      window.localStorage.setItem(storageKey, encodedProgress);
      Object.defineProperty(Storage.prototype, "setItem", {
        configurable: true,
        value: () => {
          throw new DOMException("Quota exceeded", "QuotaExceededError");
        },
      });
    },
    {
      encodedProgress: encodeProgress(initialProgress),
      storageKey: PROGRESS_STORAGE_KEY,
    },
  );
  await page.goto("/");

  await page.getByRole("button", { name: "続きから" }).click();
  await expectIdlePlay(page, 1);
  for (const direction of STAGE_ONE_SOLUTION.slice(0, -1)) {
    await completeAnimatedMove(page, direction as DirectionCode);
  }
  const finalMove = await clickFinalMoveAndSnapshot(
    page,
    STAGE_ONE_SOLUTION.at(-1) as DirectionCode,
  );

  expect(JSON.parse(finalMove.rawProgress ?? "null")).toEqual(initialProgress);
  await expect(page.getByTestId("save-failure-notice")).toBeVisible();
  const result = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(result).toBeVisible({ timeout: 5_000 });
  await result.getByRole("button", { name: "ステージ選択" }).click();

  await expect(
    page.getByRole("button", { name: "ステージ2、いまのステージ" }),
  ).toBeEnabled();
  await expect(page.getByTestId("save-failure-notice")).toHaveCount(0);
  expect(await readProgress(page)).toEqual(initialProgress);
});

test("Stage 10 QA入力列からゲームクリアし、再読込後も全クリアを復元する", async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const completedThroughNine = LEVELS.slice(0, 9);
  const progressThroughNine: ProgressV2 = {
    version: 2,
    highestUnlocked: 10,
    completed: completedThroughNine.map((level) => level.id),
    bestMovesByStage: Object.fromEntries(
      completedThroughNine.map((level) => [level.id, level.optimalMoves]),
    ),
  };
  await seedProgress(page, progressThroughNine);
  await page.goto("/");

  await page.getByRole("button", { name: "続きから" }).click();
  await expectIdlePlay(page, 10);

  for (const [index, direction] of Array.from(
    STAGE_TEN_SOLUTION,
  ).entries()) {
    await page.keyboard.press(DIRECTION_KEYS[direction as DirectionCode]);
    await expectMoveCount(page, index + 1);
  }

  const finalResult = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(finalResult).toBeVisible();
  await expect(
    finalResult.getByRole("button", { name: "ゲームクリアへ" }),
  ).toBeVisible();

  const completedProgress: ProgressV2 = {
    version: 2,
    highestUnlocked: 10,
    completed: LEVELS.map((level) => level.id),
    bestMovesByStage: Object.fromEntries(
      LEVELS.map((level) => [level.id, level.optimalMoves]),
    ),
  };
  await expect.poll(() => readProgress(page)).toEqual(completedProgress);
  await finalResult.getByRole("button", { name: "ゲームクリアへ" }).click();
  await expect(
    page.getByRole("heading", { name: "ゲームクリア" }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "ゲームクリア" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "ステージ10、クリア済み、ベスト36手",
    }),
  ).toBeEnabled();
  expect(await readProgress(page)).toEqual(completedProgress);
});
