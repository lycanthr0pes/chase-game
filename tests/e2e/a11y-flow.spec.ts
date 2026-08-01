import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type Locator,
  type Page,
} from "@playwright/test";

const PROGRESS_STORAGE_KEY = "chase-game:progress:v1";
const OPTIMAL_MOVES = [3, 6, 7, 10, 13, 16, 19, 23, 27, 30] as const;
const STAGE_TEN_SOLUTION = "RRDDLLDDDDRRUURRDDRRUUUULLUURR";

const HEADING_COPY = {
  title: "猫とネズミの おいかけっこ",
  "stage-select": "ステージをえらぶ",
  help: "あそびかた",
  "stage-clear": "ステージクリア",
  "game-clear": "ゲームクリア",
} as const;

function encodedProgress(completedCount: number): string {
  const completed = Array.from(
    { length: completedCount },
    (_, index) => `stage-${String(index + 1).padStart(2, "0")}`,
  );

  return JSON.stringify({
    version: 1,
    highestUnlocked: Math.min(completedCount + 1, OPTIMAL_MOVES.length),
    completed,
    bestMovesByStage: Object.fromEntries(
      completed.map((id, index) => [id, OPTIMAL_MOVES[index]]),
    ),
  });
}

async function seedReturningProgress(
  page: Page,
  completedCount: number,
): Promise<void> {
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, value),
    {
      key: PROGRESS_STORAGE_KEY,
      value: encodedProgress(completedCount),
    },
  );
}

async function expectNoCriticalOrSeriousAxeViolations(
  page: Page,
  state: string,
): Promise<void> {
  const results = await new AxeBuilder({ page })
    .include('[data-testid="app-root"]')
    .analyze();
  const violations = results.violations
    .filter(
      ({ impact }) => impact === "critical" || impact === "serious",
    )
    .map(({ id, impact, help, nodes }) => ({
      id,
      impact,
      help,
      targets: nodes.map(({ target }) => target),
    }));

  expect(
    violations,
    `${state} has critical/serious axe violations:\n${JSON.stringify(violations, null, 2)}`,
  ).toEqual([]);
}

async function expectPixelHeading(
  page: Page,
  level: 1 | 2,
  heading: keyof typeof HEADING_COPY,
): Promise<Locator> {
  const locator = page.locator(`h${level}[data-heading="${heading}"]`);
  await expect(locator).toHaveCount(1);
  await expect(locator).toHaveAccessibleName(HEADING_COPY[heading]);
  await expect(locator.locator("img")).toHaveAttribute("alt", "");
  await expect(locator.locator("img")).toHaveAttribute("aria-hidden", "true");
  return locator;
}

async function expectSingleH1(page: Page, name: string): Promise<Locator> {
  const headings = page.locator("h1");
  await expect(headings).toHaveCount(1);
  await expect(headings).toHaveAccessibleName(name);
  return headings;
}

async function expectMinimumTargetSize(
  page: Page,
  context: string,
): Promise<void> {
  const targets = await page
    .getByTestId("app-root")
    .locator(
      "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    )
    .evaluateAll((elements) =>
      elements
        .filter((element) => {
          const style = window.getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return (
            style.display !== "none" &&
            style.visibility !== "hidden" &&
            rect.width > 0 &&
            rect.height > 0
          );
        })
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            name:
              element.getAttribute("aria-label") ??
              element.textContent?.trim() ??
              element.tagName,
            width: rect.width,
            height: rect.height,
          };
        }),
    );

  const undersized = targets.filter(
    ({ width, height }) => width < 44 || height < 44,
  );
  expect(
    undersized,
    `${context} has interactive targets smaller than 44x44px:\n${JSON.stringify(undersized, null, 2)}`,
  ).toEqual([]);
}

async function expectUniqueLiveAnnouncements(page: Page): Promise<void> {
  const regions = page.getByTestId("app-root").locator("[aria-live]");
  const messages = (await regions.allTextContents())
    .map((message) => message.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  expect(new Set(messages).size).toBe(messages.length);
  for (const region of await regions.all()) {
    await expect(region).toHaveAttribute("aria-atomic", "true");
  }
}

function actorCoordinates(summary: string | null): string {
  const match = summary?.match(/猫は(\d+行\d+列)。ネズミは(\d+行\d+列)/);
  if (match === null || match === undefined) {
    throw new Error(`Board summary has no actor coordinates: ${summary}`);
  }
  return `${match[1]}:${match[2]}`;
}

test.describe("QA-01 / QA-08 accessibility and input flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("loading and title expose one exact h1 and clean semantics", async ({
    page,
  }) => {
    await page.route(/\/_next\/static\/.*\.js(?:\?.*)?$/, (route) =>
      route.abort(),
    );
    await page.goto("/");
    await expect(page.locator('[data-screen="loading"]')).toBeVisible();
    await expectPixelHeading(page, 1, "title");
    await expectSingleH1(page, HEADING_COPY.title);
    await expectUniqueLiveAnnouncements(page);
    await expectNoCriticalOrSeriousAxeViolations(page, "loading");

    await page.unroute(/\/_next\/static\/.*\.js(?:\?.*)?$/);
    await page.goto("/");
    await expect(page.locator('[data-screen="title"]')).toBeVisible();
    await expectPixelHeading(page, 1, "title");
    await expectSingleH1(page, HEADING_COPY.title);
    await expectMinimumTargetSize(page, "title");
    await expectUniqueLiveAnnouncements(page);
    await expectNoCriticalOrSeriousAxeViolations(page, "title");
  });

  test("Help traps focus, blocks game keys, closes with Escape, and restores focus", async ({
    page,
  }) => {
    await seedReturningProgress(page, 0);
    await page.goto("/");
    await page.getByRole("button", { name: "続きから" }).click();
    const gameInfo = page.getByRole("group", { name: "ゲーム情報" });
    const trigger = page.getByRole("button", { name: "遊び方を開く" });
    await trigger.focus();
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: "あそびかた" });
    await expect(dialog).toBeVisible();
    await expectPixelHeading(page, 2, "help");
    await expectSingleH1(page, "ステージ 1");
    await expect(page.locator("h2")).toHaveCount(1);

    const iconClose = dialog.getByRole("button", { name: "閉じる" });
    const textClose = dialog.getByRole("button", { name: "とじる" });
    await expect(iconClose).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(textClose).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(iconClose).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(textClose).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("d");
    await expect(gameInfo).toContainText("手数0");

    await expectMinimumTargetSize(page, "help dialog");
    await expectNoCriticalOrSeriousAxeViolations(page, "help dialog");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("stage selection and reset dialog preserve hierarchy, trap, and origin focus", async ({
    page,
  }) => {
    await seedReturningProgress(page, 1);
    await page.goto("/");
    await expect(page.locator('[data-screen="stage-select"]')).toBeVisible();
    await expectPixelHeading(page, 1, "stage-select");
    await expectSingleH1(page, HEADING_COPY["stage-select"]);
    await expectMinimumTargetSize(page, "stage selection");
    await expectNoCriticalOrSeriousAxeViolations(page, "stage selection");

    const trigger = page.getByRole("button", { name: "進捗をリセット" });
    await trigger.focus();
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "進行をリセット？" });
    const cancel = dialog.getByRole("button", { name: "キャンセル" });
    const close = dialog.getByRole("button", { name: "閉じる" });
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(cancel).toBeFocused();
    await expectMinimumTargetSize(page, "progress reset dialog");
    await expectNoCriticalOrSeriousAxeViolations(
      page,
      "progress reset dialog",
    );

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("Arrow, WASD, and D-pad resolve identically and the play view is fully described", async ({
    page,
  }) => {
    await seedReturningProgress(page, 0);
    await page.goto("/");
    await page.getByRole("button", { name: "続きから" }).click();

    const play = page.getByTestId("game-play");
    const board = page.getByRole("img", {
      name: /5行5列の盤面。猫は\d+行\d+列。ネズミは\d+行\d+列。手数\d+。/,
    });
    await expect(play).toBeVisible();
    await expectSingleH1(page, "ステージ 1");
    await expect(board).toHaveAccessibleName(
      /5行5列の盤面。猫は4行2列。ネズミは3行4列。手数0。猫の番です。/,
    );

    const actors = page.locator('[data-testid="board-actor"]');
    await expect(actors).toHaveCount(2);
    const cat = page.locator('[data-testid="board-actor"][data-character="cat"]');
    const mouse = page.locator(
      '[data-testid="board-actor"][data-character="mouse"]',
    );
    await expect(cat).toHaveCount(1);
    await expect(mouse).toHaveCount(1);
    const catImage = await cat.evaluate(
      (element) => window.getComputedStyle(element).backgroundImage,
    );
    const mouseImage = await mouse.evaluate(
      (element) => window.getComputedStyle(element).backgroundImage,
    );
    expect(catImage).toContain("/assets/pixel/actors/cat.png");
    expect(mouseImage).toContain("/assets/pixel/actors/mouse.png");
    expect(catImage).not.toBe(mouseImage);

    await expectMinimumTargetSize(page, "play");
    await expectUniqueLiveAnnouncements(page);
    await expectNoCriticalOrSeriousAxeViolations(page, "play");

    await page.keyboard.press("ArrowRight");
    const arrowCoordinates = actorCoordinates(await board.getAttribute("aria-label"));
    await expect(page.getByRole("group", { name: "ゲーム情報" })).toContainText(
      "手数1",
    );
    await page.getByRole("button", { name: "1手戻す" }).click();

    await page.keyboard.press("d");
    const wasdCoordinates = actorCoordinates(await board.getAttribute("aria-label"));
    expect(wasdCoordinates).toBe(arrowCoordinates);
    await page.getByRole("button", { name: "1手戻す" }).click();

    await page.getByRole("button", { name: "右へ移動" }).click();
    const dPadCoordinates = actorCoordinates(await board.getAttribute("aria-label"));
    expect(dPadCoordinates).toBe(arrowCoordinates);

    await page.keyboard.press("d");
    await page.getByRole("button", { name: "上へ移動" }).click();
    const clearDialog = page.getByRole("dialog", { name: "ステージクリア" });
    await expect(clearDialog).toBeVisible();
  });

  test("stage clear blocks Escape, traps focus, and focuses the next screen heading", async ({
    page,
  }) => {
    await seedReturningProgress(page, 0);
    await page.goto("/");
    await page.getByRole("button", { name: "続きから" }).click();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("d");
    await page.getByRole("button", { name: "上へ移動" }).click();

    const dialog = page.getByRole("dialog", { name: "ステージクリア" });
    const next = dialog.getByRole("button", { name: "次のステージ" });
    const replay = dialog.getByRole("button", { name: "もう一度" });
    const stageSelect = dialog.getByRole("button", { name: "ステージ選択" });
    await expect(dialog).toBeVisible();
    await expectPixelHeading(page, 2, "stage-clear");
    await expectSingleH1(page, "ステージ 1");
    await expect(next).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await expect(next).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(stageSelect).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(next).toBeFocused();
    await expectMinimumTargetSize(page, "stage clear dialog");
    await expectUniqueLiveAnnouncements(page);
    await expectNoCriticalOrSeriousAxeViolations(page, "stage clear dialog");

    await replay.click();
    const replayHeading = await expectSingleH1(page, "ステージ 1");
    await expect(replayHeading).toBeFocused();

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("d");
    await page.getByRole("button", { name: "上へ移動" }).click();
    const replayResult = page.getByRole("dialog", { name: "ステージクリア" });
    const replayNext = replayResult.getByRole("button", {
      name: "次のステージ",
    });
    await expect(replayNext).toBeFocused();
    await replayNext.click();
    const nextHeading = await expectSingleH1(page, "ステージ 2");
    await expect(nextHeading).toBeFocused();

    for (const key of [
      "ArrowRight",
      "ArrowRight",
      "ArrowDown",
      "ArrowDown",
      "ArrowLeft",
      "ArrowLeft",
    ]) {
      await page.keyboard.press(key);
    }
    const stageTwoResult = page.getByRole("dialog", {
      name: "ステージクリア",
    });
    await stageTwoResult.getByRole("button", { name: "ステージ選択" }).click();
    const stageSelectHeading = await expectPixelHeading(
      page,
      1,
      "stage-select",
    );
    await expect(stageSelectHeading).toBeFocused();
  });

  test("the final clear transition focuses an exact game-clear heading", async ({
    page,
  }) => {
    await seedReturningProgress(page, 9);
    await page.goto("/");
    await page
      .getByRole("button", { name: "ステージ10、いまのステージ" })
      .click();

    const keyForInput = {
      U: "ArrowUp",
      R: "ArrowRight",
      D: "ArrowDown",
      L: "ArrowLeft",
    } as const;
    for (const input of STAGE_TEN_SOLUTION) {
      await page.keyboard.press(keyForInput[input as keyof typeof keyForInput]);
    }

    const dialog = page.getByRole("dialog", { name: "ステージクリア" });
    const gameClear = dialog.getByRole("button", { name: "ゲームクリアへ" });
    await expect(gameClear).toBeFocused();
    await gameClear.click();

    await expect(page.locator('[data-screen="game-clear"]')).toBeVisible();
    const heading = await expectPixelHeading(page, 1, "game-clear");
    await expectSingleH1(page, HEADING_COPY["game-clear"]);
    await expect(heading).toBeFocused();
    await expect(page.locator('[aria-current="step"]')).toHaveCount(0);
    await expectMinimumTargetSize(page, "game clear");
    await expectUniqueLiveAnnouncements(page);
    await expectNoCriticalOrSeriousAxeViolations(page, "game clear");
  });
});
