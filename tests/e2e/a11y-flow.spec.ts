import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type Locator,
  type Page,
} from "@playwright/test";
import { LEVELS } from "../../lib/game";
import { PROGRESS_STORAGE_KEY } from "../../lib/storage";
import { CANONICAL_LEVEL_FIXTURES } from "../fixtures/canonical-levels";

const SAVE_FAILURE_MESSAGE = "保存できません。続けて遊べます";
const OPTIMAL_MOVES = LEVELS.map(({ optimalMoves }) => optimalMoves);
const STAGE_ONE_SOLUTION = CANONICAL_LEVEL_FIXTURES[0].qaInput;
const STAGE_TWO_SOLUTION = CANONICAL_LEVEL_FIXTURES[1].qaInput;
const STAGE_TEN_SOLUTION = CANONICAL_LEVEL_FIXTURES[9].qaInput;
const KEY_FOR_INPUT = {
  U: "ArrowUp",
  R: "ArrowRight",
  D: "ArrowDown",
  L: "ArrowLeft",
} as const;

const ACCESSIBILITY_VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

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
    version: 2,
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

async function playQaInput(page: Page, qaInput: string): Promise<void> {
  for (const input of qaInput) {
    const gameInfo = page.getByRole("group", { name: "ゲーム情報" });
    const movesBeforeInput = Number(
      (await gameInfo.textContent())?.match(/手数(\d+)/)?.[1],
    );
    expect(Number.isInteger(movesBeforeInput)).toBe(true);

    await page.keyboard.press(KEY_FOR_INPUT[input as keyof typeof KEY_FOR_INPUT]);

    await expect(gameInfo).toContainText(`手数${movesBeforeInput + 1}`, {
      timeout: 5_000,
    });

    const play = page.getByTestId("game-play");
    if ((await play.count()) > 0) {
      await expect(play).toHaveAttribute("data-input-locked", "false", {
        timeout: 5_000,
      });
    }
  }
}

async function expectNoCriticalOrSeriousAxeViolations(
  page: Page,
  state: string,
): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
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

async function holdPresentationTimers(
  page: Page,
  firstHeldDelayMs: number,
): Promise<void> {
  await page.evaluate((threshold) => {
    const nativeSetTimeout = window.setTimeout;
    window.setTimeout = ((
      handler: TimerHandler,
      timeout = 0,
      ...args: unknown[]
    ) => {
      const delay = timeout >= threshold ? 60_000 + timeout : timeout;
      return Reflect.apply(nativeSetTimeout, window, [handler, delay, ...args]);
    }) as typeof window.setTimeout;
  }, firstHeldDelayMs);
}

async function expectPixelHeading(
  page: Page,
  level: 1 | 2,
  heading: keyof typeof HEADING_COPY,
): Promise<Locator> {
  const locator = page.locator(`h${level}[data-heading="${heading}"]`);
  await expect(locator).toHaveCount(1);
  await expect(locator).toHaveAccessibleName(HEADING_COPY[heading]);
  const image = locator.locator("img");
  await expect(image).toHaveAttribute("alt", "");
  await expect(image).toHaveAttribute("aria-hidden", "true");
  await expect(image).toHaveAttribute("loading", "eager");
  await expect
    .poll(() =>
      image.evaluate((node) => ({
        complete: (node as HTMLImageElement).complete,
        naturalWidth: (node as HTMLImageElement).naturalWidth,
      })),
    )
    .toEqual({ complete: true, naturalWidth: expect.any(Number) });
  expect(
    await image.evaluate(
      (node) => (node as HTMLImageElement).naturalWidth,
    ),
  ).toBeGreaterThan(0);
  return locator;
}

async function expectSingleH1(page: Page, name: string): Promise<Locator> {
  const headings = page.getByRole("heading", { level: 1 });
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
      "button, a[href], input, select, textarea, [role='button']",
    )
    .evaluateAll((elements) =>
      elements
        .filter((element) => {
          const style = window.getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return (
            element.closest('[aria-hidden="true"], [inert]') === null &&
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

  // Chromium may report a declared 44px target a fraction below 44 due to
  // device-pixel rounding (for example 43.99988px).
  const undersized = targets.filter(
    ({ width, height }) => width < 43.999 || height < 43.999,
  );
  expect(
    undersized,
    `${context} has interactive targets smaller than 44x44px:\n${JSON.stringify(undersized, null, 2)}`,
  ).toEqual([]);
}

function expectLiveRegionContract(page: Page, expectedCount: 0): Promise<null>;
function expectLiveRegionContract(
  page: Page,
  expectedCount: 1,
): Promise<Locator>;
async function expectLiveRegionContract(
  page: Page,
  expectedCount: 0 | 1,
): Promise<Locator | null> {
  const regions = page.getByTestId("app-root").getByRole("status");
  await expect(regions).toHaveCount(expectedCount);
  if (expectedCount === 0) {
    return null;
  }

  const region = regions.first();
  await expect(region).toHaveAttribute("role", "status");
  await expect(region).toHaveAttribute("aria-live", "polite");
  await expect(region).toHaveAttribute("aria-atomic", "true");
  return region;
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
    await expectLiveRegionContract(page, 1);
    await expectNoCriticalOrSeriousAxeViolations(page, "loading");

    await page.unroute(/\/_next\/static\/.*\.js(?:\?.*)?$/);
    await page.goto("/");
    await expect(page.locator('[data-screen="title"]')).toBeVisible();
    await expectPixelHeading(page, 1, "title");
    await expectSingleH1(page, HEADING_COPY.title);
    await expectMinimumTargetSize(page, "title");
    await expectLiveRegionContract(page, 0);
    await expectNoCriticalOrSeriousAxeViolations(page, "title");
  });

  test("Help traps focus, blocks game keys, closes with Escape, and restores focus", async ({
    page,
  }) => {
    await seedReturningProgress(page, 0);
    await page.goto("/");
    await expect(
      page.locator(
        'link[rel="preload"][as="image"][href="/assets/pixel/headings/stage-clear.png"]',
      ),
    ).toHaveCount(1);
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
    await expect(dialog.getByRole("button")).toHaveCount(1);
    await expect(
      dialog.getByRole("button", { name: "とじる" }),
    ).toHaveCount(0);
    await expect(iconClose).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(iconClose).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(iconClose).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("d");
    await expect(gameInfo).toContainText("手数0");

    await expectMinimumTargetSize(page, "help dialog");
    await expectNoCriticalOrSeriousAxeViolations(page, "help dialog");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("横画面のHelpでは矢印キーでmodalをスクロールしゲームを動かさない", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await seedReturningProgress(page, 0);
    await page.goto("/");
    await page.getByRole("button", { name: "続きから" }).click();
    const gameInfo = page.getByRole("group", { name: "ゲーム情報" });
    await page.getByRole("button", { name: "遊び方を開く" }).click();

    const dialog = page.getByRole("dialog", { name: "あそびかた" });
    const modalLayer = page.locator('[data-dialog-open="true"]');
    await expect(dialog).toBeVisible();
    const initial = await modalLayer.evaluate((element) => ({
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      scrollTop: element.scrollTop,
    }));
    expect(initial.scrollHeight).toBeGreaterThan(initial.clientHeight);

    await page.keyboard.press("ArrowDown");
    await expect
      .poll(() => modalLayer.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(initial.scrollTop);
    await expect(gameInfo).toContainText("手数0");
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
    await expectLiveRegionContract(page, 0);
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
      name: /7行7列の盤面。猫は\d+行\d+列。ネズミは\d+行\d+列。手数\d+。/,
    });
    await expect(play).toBeVisible();
    await expectSingleH1(page, "ステージ 1");
    await expect(board).toHaveAccessibleName(
      /7行7列の盤面。猫は3行2列。ネズミは6行2列。手数0。猫の番です。/,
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
    await expectLiveRegionContract(page, 1);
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

    await playQaInput(page, STAGE_ONE_SOLUTION.slice(1));
    const clearDialog = page.getByRole("dialog", { name: "ステージクリア" });
    await expect(clearDialog).toBeVisible();
  });

  test("play stage-select return is keyboard accessible and focuses the destination heading", async ({
    page,
  }) => {
    await seedReturningProgress(page, 0);
    await page.goto("/");
    await page.getByRole("button", { name: "続きから" }).click();

    const stageSelect = page.getByRole("button", {
      name: "ステージ選択へ戻る",
    });
    await expect(stageSelect).toBeEnabled();
    await stageSelect.focus();
    await expect(stageSelect).toBeFocused();
    await expectMinimumTargetSize(page, "play stage-select return");

    await page.keyboard.press("Enter");
    const heading = await expectPixelHeading(page, 1, "stage-select");
    await expectSingleH1(page, HEADING_COPY["stage-select"]);
    await expect(heading).toBeFocused();
    await expectNoCriticalOrSeriousAxeViolations(
      page,
      "play stage-select return",
    );
  });

  test("stage clear blocks Escape, traps focus, and focuses the next screen heading", async ({
    page,
  }) => {
    await seedReturningProgress(page, 0);
    await page.goto("/");
    await page.getByRole("button", { name: "続きから" }).click();
    await playQaInput(page, STAGE_ONE_SOLUTION);

    const dialog = page.getByRole("dialog", { name: "ステージクリア" });
    const next = dialog.getByRole("button", { name: "次のステージ" });
    const replay = dialog.getByRole("button", { name: "もう一度" });
    const stageSelect = dialog.getByRole("button", { name: "ステージ選択" });
    await expect(dialog).toBeVisible();
    const stageClearHeading = await expectPixelHeading(
      page,
      2,
      "stage-clear",
    );
    const stageClearImageSource = await stageClearHeading
      .locator("img")
      .getAttribute("src");
    expect(stageClearImageSource).not.toBeNull();
    const stageClearImageResponse = await page.request.get(
      new URL(stageClearImageSource ?? "", page.url()).href,
    );
    expect(stageClearImageResponse.status()).toBe(200);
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
    await expectLiveRegionContract(page, 1);
    await expectNoCriticalOrSeriousAxeViolations(page, "stage clear dialog");

    await replay.click();
    const replayHeading = await expectSingleH1(page, "ステージ 1");
    await expect(replayHeading).toBeFocused();

    await playQaInput(page, STAGE_ONE_SOLUTION);
    const replayResult = page.getByRole("dialog", { name: "ステージクリア" });
    const replayNext = replayResult.getByRole("button", {
      name: "次のステージ",
    });
    await expect(replayNext).toBeFocused();
    await replayNext.click();
    const nextHeading = await expectSingleH1(page, "ステージ 2");
    await expect(nextHeading).toBeFocused();

    await playQaInput(page, STAGE_TWO_SOLUTION);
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

    await playQaInput(page, STAGE_TEN_SOLUTION);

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
    await expectLiveRegionContract(page, 1);
    await expectNoCriticalOrSeriousAxeViolations(page, "game clear");
  });

  for (const viewport of ACCESSIBILITY_VIEWPORTS) {
    test(`${viewport.width}x${viewport.height}のタイトルとプレイ画面を文書全体で監査する`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto("/");

      await expect(page.locator('[data-screen="title"]')).toBeVisible();
      await expectMinimumTargetSize(page, `${viewport.name} title`);
      await expectLiveRegionContract(page, 0);
      await expectNoCriticalOrSeriousAxeViolations(
        page,
        `${viewport.name} title`,
      );

      await page.getByRole("button", { name: "ゲームを始める" }).click();
      await expect(page.getByTestId("game-play")).toBeVisible();
      await expectMinimumTargetSize(page, `${viewport.name} play`);
      await expectLiveRegionContract(page, 1);
      await expectNoCriticalOrSeriousAxeViolations(
        page,
        `${viewport.name} play`,
      );
    });
  }

  test("no-preference motionの無効入力と同時移動中を監査する", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await page.getByRole("button", { name: "ゲームを始める" }).click();
    await holdPresentationTimers(page, 160);

    let play = page.getByTestId("game-play");
    await page.keyboard.press("ArrowLeft");
    await expect(play).toHaveAttribute("data-presentation-phase", "blocked");
    await expect(play).toHaveAttribute("data-input-locked", "false");
    await expect(page.getByTestId("board-blocked-feedback")).toBeVisible();
    const invalidRegion = await expectLiveRegionContract(page, 1);
    await expect(invalidRegion).toContainText(
      "猫はそこには進めません。ネズミは動きません。",
    );
    await expectMinimumTargetSize(page, "invalid move");
    await expectNoCriticalOrSeriousAxeViolations(page, "invalid move");

    await page.evaluate(() => window.localStorage.clear());
    await page.goto("/");
    await page.getByRole("button", { name: "ゲームを始める" }).click();
    await holdPresentationTimers(page, 40);
    play = page.getByTestId("game-play");
    await page.keyboard.press("ArrowRight");
    await expect(play).toHaveAttribute("data-presentation-phase", "actorsMove");
    await expect(play).toHaveAttribute("data-input-locked", "true");
    await expect(play).toHaveAttribute("aria-busy", "true");
    const actorsMoveRegion = await expectLiveRegionContract(page, 1);
    await expect(actorsMoveRegion).toContainText(
      "猫とネズミが同時に移動しています。",
    );
    await expectMinimumTargetSize(page, "mouse moving");
    await expectNoCriticalOrSeriousAxeViolations(page, "mouse moving");
  });

  test("アクセシビリティツリーは恒久main名と単一の盤面・状態だけを公開する", async ({
    page,
  }) => {
    await page.goto("/");
    const main = page.getByRole("main", { name: "猫とネズミのゲーム" });
    const titleSnapshot = await main.ariaSnapshot();
    expect(titleSnapshot).toContain('- main "猫とネズミのゲーム":');
    expect(
      titleSnapshot.match(/- heading "猫とネズミの おいかけっこ"/g),
    ).toHaveLength(1);
    expect(titleSnapshot).not.toContain(
      '- img "猫とネズミの おいかけっこ"',
    );

    await page.getByRole("button", { name: "ゲームを始める" }).click();
    const playSnapshot = await main.ariaSnapshot();
    expect(playSnapshot).toContain('- main "猫とネズミのゲーム":');
    expect(playSnapshot.match(/- heading "ステージ 1"/g)).toHaveLength(1);
    expect(
      playSnapshot.match(/- img "7行7列の盤面。猫は3行2列。ネズミは6行2列。手数0。猫の番です。"/g),
    ).toHaveLength(1);
    expect(playSnapshot.match(/- status:/g)).toHaveLength(1);
    expect(playSnapshot).not.toContain("cat.png");
    expect(playSnapshot).not.toContain("mouse.png");
    await expect(page.locator('h1 img[alt=""][aria-hidden="true"]')).toHaveCount(
      0,
    );
    await expect(page.locator('[data-testid="board-actor"]')).toHaveCount(2);
    await expect(
      page.locator('[data-testid="board-actor-layer"]'),
    ).toHaveAttribute("aria-hidden", "true");
  });

  test("キーボードだけで開始からクリアまで進み移動後にD-padへフォーカスを戻す", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");

    await expectSingleH1(page, HEADING_COPY.title);
    await expect(page.locator("h1")).toBeFocused();
    await page.keyboard.press("Tab");
    const start = page.getByRole("button", { name: "ゲームを始める" });
    await expect(start).toBeFocused();
    await page.keyboard.press("Enter");

    const play = page.getByTestId("game-play");
    await expect(page.getByRole("heading", { name: "ステージ 1" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "上へ移動" })).toBeFocused();
    await page.keyboard.press("Tab");
    const right = page.getByRole("button", { name: "右へ移動" });
    await expect(right).toBeFocused();

    for (const expectedMoves of [1, 2]) {
      await page.keyboard.press("Space");
      await expect(play).toHaveAttribute("data-input-locked", "true");
      await expect(play).toHaveAttribute("data-input-locked", "false", {
        timeout: 5_000,
      });
      await expect(right).toBeFocused();
      await expect(
        page.getByRole("group", { name: "ゲーム情報" }),
      ).toContainText(`手数${expectedMoves}`);
    }

    await playQaInput(page, STAGE_ONE_SOLUTION.slice(2));
    const result = page.getByRole("dialog", { name: "ステージクリア" });
    await expect(result).toBeVisible({ timeout: 5_000 });
    await expect(
      result.getByRole("button", { name: "次のステージ" }),
    ).toBeFocused();
  });

  test("入力ロック中とキーリピート中の矢印キーはスクロールを起こさない", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await page.getByRole("button", { name: "ゲームを始める" }).click();
    await holdPresentationTimers(page, 40);

    const play = page.getByTestId("game-play");
    await page.getByRole("button", { name: "右へ移動" }).click();
    await expect(play).toHaveAttribute("data-input-locked", "true");
    await page.evaluate(() => {
      document.documentElement.style.minHeight = "2000px";
      document.body.style.minHeight = "2000px";
      window.scrollTo(0, 500);
      const qaWindow = window as typeof window & {
        __qa08ArrowEvents: Array<{
          defaultPrevented: boolean;
          key: string;
          repeat: boolean;
        }>;
      };
      qaWindow.__qa08ArrowEvents = [];
      window.addEventListener("keydown", (event) => {
        if (event.key.startsWith("Arrow")) {
          qaWindow.__qa08ArrowEvents.push({
            defaultPrevented: event.defaultPrevented,
            key: event.key,
            repeat: event.repeat,
          });
        }
      });
    });
    const initialScrollY = await page.evaluate(() => window.scrollY);

    await page.keyboard.down("ArrowDown");
    await page.keyboard.down("ArrowDown");
    await page.keyboard.up("ArrowDown");
    await page.waitForTimeout(100);

    const observed = await page.evaluate(() => {
      const qaWindow = window as typeof window & {
        __qa08ArrowEvents: Array<{
          defaultPrevented: boolean;
          key: string;
          repeat: boolean;
        }>;
      };
      return {
        events: qaWindow.__qa08ArrowEvents,
        scrollY: window.scrollY,
      };
    });
    expect(observed.events).toHaveLength(2);
    expect(observed.events.every(({ defaultPrevented }) => defaultPrevented)).toBe(
      true,
    );
    expect(observed.events.some(({ repeat }) => repeat)).toBe(true);
    expect(observed.scrollY).toBe(initialScrollY);
    await expect(play).toHaveAttribute("data-presentation-phase", "actorsMove");
    await expect(
      page.getByRole("group", { name: "ゲーム情報" }),
    ).toContainText("手数1");
  });

  test("保存失敗中のステージクリアも単一のpolite live regionで通知する", async ({
    page,
  }) => {
    await page.addInitScript(({ key, value }) => {
      window.localStorage.setItem(key, value);
      Object.defineProperty(Storage.prototype, "setItem", {
        configurable: true,
        value: () => {
          throw new DOMException("Quota exceeded", "QuotaExceededError");
        },
        writable: true,
      });
    }, {
      key: PROGRESS_STORAGE_KEY,
      value: encodedProgress(0),
    });
    await page.goto("/");
    await expect(page.locator('[data-screen="stage-select"]')).toBeVisible();
    await expect(page.getByTestId("save-failure-notice")).toHaveCount(0);
    await page.getByRole("button", { name: "続きから" }).click();
    await playQaInput(page, STAGE_ONE_SOLUTION);

    await expect(
      page.getByRole("dialog", { name: "ステージクリア" }),
    ).toBeVisible();
    await expect(page.getByTestId("save-failure-notice")).toContainText(
      SAVE_FAILURE_MESSAGE,
    );
    await expect(page.getByTestId("save-failure-notice")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    const region = await expectLiveRegionContract(page, 1);
    await expect(region).toContainText(SAVE_FAILURE_MESSAGE);
    await expect(region).toContainText("猫がネズミを捕まえました。");
    const accessibleSnapshot = await page.locator("main").ariaSnapshot();
    expect(accessibleSnapshot.split(SAVE_FAILURE_MESSAGE)).toHaveLength(2);
    await expectNoCriticalOrSeriousAxeViolations(
      page,
      "save failure stage clear",
    );
  });
});
