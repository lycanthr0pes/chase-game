import { expect, test, type Page } from "@playwright/test";

import { LEVELS } from "../../lib/game";
import { PROGRESS_STORAGE_KEY } from "../../lib/storage";

type DirectionCode = "U" | "R" | "D" | "L";

const STATIC_EXPORT_PROJECT = "static-export-chromium";
const STATIC_EXPORT_HEADER = "x-chase-static-export";

const QA_INPUTS = [
  "RRU",
  "RRDDLL",
  "DDLLDDR",
  "RDDLLDDLLU",
  "RDDRRDDLLLLUU",
  "DDDDRRRRUULLUURR",
  "DLLLLDDRRDDRRUURRDD",
  "RRUURRDDRRDDDDLLLLUULLD",
  "DDDDDRRUURRDDRRUUUULLUULLDD",
  "RRDDLLDDDDRRUURRDDRRUUUULLUURR",
] as const;

const DIRECTION_KEYS = {
  U: "ArrowUp",
  R: "ArrowRight",
  D: "ArrowDown",
  L: "ArrowLeft",
} as const satisfies Record<DirectionCode, string>;

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

function directionCode(value: string): DirectionCode {
  if (value !== "U" && value !== "R" && value !== "D" && value !== "L") {
    throw new TypeError(`Unknown QA direction ${value}.`);
  }
  return value;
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
    await page.keyboard.press(DIRECTION_KEYS[directionCode(value)]);
    await expect(moveMetric(page)).toHaveText(
      new RegExp(`^手数\\s*${index + 1}$`),
    );
  }

  await expect(
    page.getByRole("dialog", { name: "ステージクリア" }),
  ).toBeVisible();
}

test("QA-04: localStorageへの書き込み不能後もメモリ進捗だけで全10面をクリアする", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "setItem", {
      configurable: true,
      value: () => {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      },
      writable: true,
    });
  });
  await page.goto("/");

  await expect(
    page.getByText("保存できません。続けて遊べます"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "ゲームを始める" }).click();

  for (const [stageIndex, input] of QA_INPUTS.entries()) {
    const stageNumber = stageIndex + 1;
    const level = LEVELS[stageIndex];
    if (level === undefined) {
      throw new RangeError(`Stage ${stageNumber} is missing.`);
    }

    await solveCurrentStage(page, stageNumber, input);
    const result = page.getByRole("dialog", { name: "ステージクリア" });
    await expect(
      result.getByRole("group", {
        name: `今回${level.optimalMoves}手、自己ベスト${level.optimalMoves}手、ベスト更新`,
      }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          (storageKey) => window.localStorage.getItem(storageKey),
          PROGRESS_STORAGE_KEY,
        ),
      )
      .toBeNull();

    if (stageNumber < LEVELS.length) {
      await result.getByRole("button", { name: "次のステージ" }).click();
      await expectIdleStage(page, stageNumber + 1);
    } else {
      await result.getByRole("button", { name: "ゲームクリアへ" }).click();
    }
  }

  await expect(page.getByRole("heading", { name: "ゲームクリア" })).toBeVisible();
  for (const [stageIndex, level] of LEVELS.entries()) {
    await expect(
      page.getByRole("button", {
        name: `ステージ${stageIndex + 1}、クリア済み、ベスト${level.optimalMoves}手`,
      }),
    ).toBeEnabled();
  }
  await expect(
    page.evaluate(() => {
      try {
        window.localStorage.setItem("qa04-write-probe", "unreachable");
        return "write-succeeded";
      } catch (error) {
        return error instanceof DOMException
          ? `${error.name}:${error.message}`
          : String(error);
      }
    }),
  ).resolves.toBe("QuotaExceededError:Quota exceeded");
  await expect(
    page.evaluate(
      (storageKey) => window.localStorage.getItem(storageKey),
      PROGRESS_STORAGE_KEY,
    ),
  ).resolves.toBeNull();
});

test("[static-export] productionのoutを実HTTP配信して主要フローを遊べる", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== STATIC_EXPORT_PROJECT,
    "Run with playwright.static.config.ts after the regular E2E suite.",
  );

  const failedResponses: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) {
      failedResponses.push(`${response.status()} ${response.url()}`);
    }
  });

  const documentResponse = await page.goto("/");
  expect(documentResponse).not.toBeNull();
  expect(documentResponse?.status()).toBe(200);
  expect(documentResponse?.headers()[STATIC_EXPORT_HEADER]).toBe("1");
  await expect(page).toHaveTitle("猫とネズミの おいかけっこ");
  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await solveCurrentStage(page, 1, QA_INPUTS[0]);
  const result = page.getByRole("dialog", { name: "ステージクリア" });
  await expect(
    result.getByRole("group", {
      name: "今回3手、自己ベスト3手、ベスト更新",
    }),
  ).toBeVisible();
  await result.getByRole("button", { name: "次のステージ" }).click();
  await expectIdleStage(page, 2);

  expect(failedResponses).toEqual([]);
  const loadedStaticResources = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((url) => url.includes("/_next/static/")),
  );
  expect(loadedStaticResources.length).toBeGreaterThan(0);
});
