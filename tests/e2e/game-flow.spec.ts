import { expect, test, type Page } from "@playwright/test";

import { LEVELS, type ProgressV1 } from "../../lib/game";
import {
  createInitialProgress,
  encodeProgress,
  PROGRESS_STORAGE_KEY,
} from "../../lib/storage";

type DirectionCode = "U" | "R" | "D" | "L";

const STAGE_TEN_SOLUTION = "RRDDLLDDDDRRUURRDDRRUUUULLUURR";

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

async function readProgress(page: Page): Promise<ProgressV1 | null> {
  return page.evaluate((storageKey) => {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) {
      return null;
    }

    try {
      return JSON.parse(raw) as ProgressV1;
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

async function seedProgress(page: Page, progress: ProgressV1): Promise<void> {
  await seedRawProgress(page, encodeProgress(progress));
}

async function solveStageOneThroughFinalMove(page: Page): Promise<void> {
  await completeAnimatedMove(page, "R");
  await completeAnimatedMove(page, "R");
  await moveButton(page, "U").click();
  await expect(
    page.getByRole("dialog", { name: "ステージクリア" }),
  ).toBeVisible({ timeout: 5_000 });
}

test("初回Stage 1を即時保存し、演出後に解放・再挑戦・再読込を復元する", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expectIdlePlay(page, 1);

  await completeAnimatedMove(page, "R");
  await completeAnimatedMove(page, "R");
  const finalMove = await clickFinalMoveAndSnapshot(page, "U");
  const stageOneProgress: ProgressV1 = {
    version: 1,
    highestUnlocked: 2,
    completed: ["stage-01"],
    bestMovesByStage: { "stage-01": 3 },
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
      name: "今回3手、自己ベスト3手、ベスト更新",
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
      name: "ステージ1、クリア済み、ベスト3手",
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
      name: "ステージ1、クリア済み、ベスト3手",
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
  await expect(
    page.getByText("保存できません。続けて遊べます"),
  ).toHaveCount(0);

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
  await completeAnimatedMove(page, "R");
  await completeAnimatedMove(page, "R");
  const finalMove = await clickFinalMoveAndSnapshot(page, "U");

  expect(JSON.parse(finalMove.rawProgress ?? "null")).toEqual(initialProgress);
  await expect(
    page.getByText("保存できません。続けて遊べます"),
  ).toBeVisible();
  const result = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(result).toBeVisible({ timeout: 5_000 });
  await result.getByRole("button", { name: "ステージ選択" }).click();

  await expect(
    page.getByRole("button", { name: "ステージ2、いまのステージ" }),
  ).toBeEnabled();
  await expect(
    page.getByText("保存できません。続けて遊べます"),
  ).toHaveCount(0);
  expect(await readProgress(page)).toEqual(initialProgress);
});

test("Stage 10 QA入力列からゲームクリアし、再読込後も全クリアを復元する", async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const completedThroughNine = LEVELS.slice(0, 9);
  const progressThroughNine: ProgressV1 = {
    version: 1,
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

  const completedProgress: ProgressV1 = {
    version: 1,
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
      name: "ステージ10、クリア済み、ベスト30手",
    }),
  ).toBeEnabled();
  expect(await readProgress(page)).toEqual(completedProgress);
});
