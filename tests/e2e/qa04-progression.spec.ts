import { expect, test, type Page } from "@playwright/test";

import { LEVELS, type ProgressV2 } from "../../lib/game";
import {
  createInitialProgress,
  encodeProgress,
  PROGRESS_STORAGE_KEY,
} from "../../lib/storage";
import { CANONICAL_QA_INPUTS } from "../fixtures/canonical-levels";

type DirectionCode = "U" | "R" | "D" | "L";

const QA_INPUTS = CANONICAL_QA_INPUTS;

const DIRECTION_KEYS = {
  U: "ArrowUp",
  R: "ArrowRight",
  D: "ArrowDown",
  L: "ArrowLeft",
} as const satisfies Record<DirectionCode, string>;

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

function playRoot(page: Page) {
  return page.getByTestId("game-play");
}

function moveMetric(page: Page) {
  return playRoot(page)
    .getByRole("group", { name: "ゲーム情報" })
    .getByText("手数", { exact: true })
    .locator("..");
}

function bestMetric(page: Page) {
  return playRoot(page)
    .getByRole("group", { name: "ゲーム情報" })
    .getByText("自己ベスト", { exact: true })
    .locator("..");
}

function directionCode(value: string): DirectionCode {
  if (value !== "U" && value !== "R" && value !== "D" && value !== "L") {
    throw new TypeError(`Unknown QA direction ${value}.`);
  }
  return value;
}

function progressThrough(completedCount: number): ProgressV2 {
  const completed = LEVELS.slice(0, completedCount);

  return {
    version: 2,
    highestUnlocked: Math.min(completedCount + 1, LEVELS.length),
    completed: completed.map((level) => level.id),
    bestMovesByStage: Object.fromEntries(
      completed.map((level) => [level.id, level.optimalMoves]),
    ),
  };
}

async function readProgress(page: Page): Promise<ProgressV2 | null> {
  return page.evaluate((storageKey) => {
    const raw = window.localStorage.getItem(storageKey);
    return raw === null ? null : (JSON.parse(raw) as ProgressV2);
  }, PROGRESS_STORAGE_KEY);
}

async function expectStoredProgress(
  page: Page,
  expected: ProgressV2,
): Promise<void> {
  await expect.poll(() => readProgress(page)).toEqual(expected);
}

async function seedProgress(page: Page, progress: ProgressV2): Promise<void> {
  await page.addInitScript(
    ({ raw, storageKey }) => {
      if (window.localStorage.getItem(storageKey) === null) {
        window.localStorage.setItem(storageKey, raw);
      }
    },
    { raw: encodeProgress(progress), storageKey: PROGRESS_STORAGE_KEY },
  );
}

async function expectIdleStage(page: Page, stageNumber: number): Promise<void> {
  await expect(
    page.getByRole("heading", { name: `ステージ ${stageNumber}` }),
  ).toBeVisible();
  await expect(playRoot(page)).toHaveAttribute(
    "data-stage-index",
    String(stageNumber - 1),
  );
  await expect(playRoot(page)).toHaveAttribute(
    "data-presentation-phase",
    "idle",
  );
  await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false");
}

async function solveCurrentStage(
  page: Page,
  stageNumber: number,
  input: string,
): Promise<void> {
  await expectIdleStage(page, stageNumber);

  for (const [index, value] of Array.from(input).entries()) {
    const direction = directionCode(value);
    await expect(playRoot(page)).toHaveAttribute("data-input-locked", "false");
    await page.keyboard.press(DIRECTION_KEYS[direction]);
    await expect(moveMetric(page)).toHaveText(
      new RegExp(`^手数\\s*${index + 1}$`),
    );
    if (index < input.length - 1) {
      await expect(playRoot(page)).toHaveAttribute(
        "data-input-locked",
        "false",
      );
    }
  }

  await expect(
    page.getByRole("dialog", { name: "ステージクリア" }),
  ).toBeVisible();
}

test("QA-04: Stage 1から10まで正規入力列で順に解き、全クリア進捗を保存する", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expect(bestMetric(page)).toHaveText(/^自己ベスト\s*未記録$/);

  for (const [stageIndex, input] of QA_INPUTS.entries()) {
    const stageNumber = stageIndex + 1;
    const level = LEVELS[stageIndex];
    if (level === undefined) {
      throw new RangeError(`Stage ${stageNumber} is missing.`);
    }

    await solveCurrentStage(page, stageNumber, input);
    await expectStoredProgress(page, progressThrough(stageNumber));

    const result = page.getByRole("dialog", { name: "ステージクリア" });
    await expect(
      result.getByRole("group", {
        name: `今回${level.optimalMoves}手、自己ベスト${level.optimalMoves}手、ベスト更新`,
      }),
    ).toBeVisible();

    if (stageNumber < LEVELS.length) {
      await result.getByRole("button", { name: "次のステージ" }).click();
      await expectIdleStage(page, stageNumber + 1);
    } else {
      await result.getByRole("button", { name: "ゲームクリアへ" }).click();
    }
  }

  await expect(page.getByRole("heading", { name: "ゲームクリア" })).toBeVisible();
  await expectStoredProgress(page, {
    version: 2,
    highestUnlocked: 10,
    completed: LEVELS.map((level) => level.id),
    bestMovesByStage: Object.fromEntries(
      LEVELS.map((level) => [level.id, level.optimalMoves]),
    ),
  });
});

test("QA-04: 再挑戦で自己ベストを更新し、遅い記録では上書きしない", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ゲームを始める" }).click();

  await solveCurrentStage(page, 1, "RRUDDDUULU");
  const firstResult = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(
    firstResult.getByRole("group", {
      name: "今回10手、自己ベスト10手、ベスト更新",
    }),
  ).toBeVisible();
  await expectStoredProgress(page, {
    version: 2,
    highestUnlocked: 2,
    completed: ["stage-01"],
    bestMovesByStage: { "stage-01": 10 },
  });

  await firstResult.getByRole("button", { name: "もう一度" }).click();
  await expect(bestMetric(page)).toHaveText(/^自己ベスト\s*10 手$/);
  await solveCurrentStage(page, 1, QA_INPUTS[0]);
  const improvedResult = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(
    improvedResult.getByRole("group", {
      name: "今回8手、自己ベスト8手、ベスト更新",
    }),
  ).toBeVisible();
  const improvedProgress: ProgressV2 = {
    version: 2,
    highestUnlocked: 2,
    completed: ["stage-01"],
    bestMovesByStage: { "stage-01": 8 },
  };
  await expectStoredProgress(page, improvedProgress);

  await improvedResult.getByRole("button", { name: "もう一度" }).click();
  await expect(bestMetric(page)).toHaveText(/^自己ベスト\s*8 手$/);
  await solveCurrentStage(page, 1, "RRUDDDUULU");
  await expect(
    page
      .getByRole("dialog", { name: "ステージクリア" })
      .getByRole("group", { name: "今回10手、自己ベスト8手" }),
  ).toBeVisible();
  await expectStoredProgress(page, improvedProgress);
});

test("QA-04: 確認ダイアログで進捗をリセットし、初回状態を保存する", async ({
  page,
}) => {
  const savedProgress: ProgressV2 = {
    version: 2,
    highestUnlocked: 4,
    completed: ["stage-01", "stage-02", "stage-03"],
    bestMovesByStage: {
      "stage-01": 8,
      "stage-02": 11,
      "stage-03": 14,
    },
  };
  await seedProgress(page, savedProgress);
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "ステージをえらぶ" }),
  ).toBeVisible();
  await expectStoredProgress(page, savedProgress);
  await page.getByRole("button", { name: "進捗をリセット" }).click();

  const confirmation = page.getByRole("dialog", { name: "進行をリセット？" });
  await expect(confirmation).toBeVisible();
  await expectStoredProgress(page, savedProgress);
  await confirmation.getByRole("button", { name: "リセット", exact: true }).click();

  const initialProgress = createInitialProgress();
  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();
  await expectStoredProgress(page, initialProgress);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "ステージをえらぶ" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "ステージ1、いまのステージ" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "ステージ2、ロック中" }),
  ).toBeDisabled();
  await expectStoredProgress(page, {
    version: 2,
    highestUnlocked: 1,
    completed: [],
    bestMovesByStage: {},
  });
});
