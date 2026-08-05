import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GameScreen, type StageCompletionResult } from "@/app/game-app";
import {
  gameAppReducer,
  type GameAppAction,
  type GameAppState,
} from "@/app/game-screen-state";
import Home from "@/app/page";
import { LEVELS, type Direction, type ProgressV2 } from "@/lib/game";
import {
  createInitialProgress,
  encodeProgress,
  PROGRESS_STORAGE_KEY,
  type ProgressSession,
} from "@/lib/storage";
import {
  CANONICAL_LEVEL_FIXTURES,
  directionsFromQa,
} from "../fixtures/canonical-levels";

const DIRECTION_LABELS = {
  up: "上へ移動",
  right: "右へ移動",
  down: "下へ移動",
  left: "左へ移動",
} as const satisfies Record<Direction, string>;

const STAGE_ONE_SOLUTION = directionsFromQa(CANONICAL_LEVEL_FIXTURES[0].qaInput);
const STAGE_TEN_SOLUTION = directionsFromQa(CANONICAL_LEVEL_FIXTURES[9].qaInput);
const originalMatchMedia = window.matchMedia;

function progressSession(progress: ProgressV2, stageIndex: number): ProgressSession {
  return {
    progressStatus: "ready",
    progress,
    isFirstVisit: false,
    selectedStageIndex: stageIndex,
    resetConfirmationOpen: false,
    saveFailureNoticePending: false,
    saveFailureNoticeShown: false,
  };
}

function directionButton(direction: Direction): HTMLElement {
  return within(screen.getByRole("group", { name: "方向操作" })).getByRole(
    "button",
    { name: DIRECTION_LABELS[direction] },
  );
}

function moveAndFinish(direction: Direction): void {
  fireEvent.click(directionButton(direction));
  act(() => vi.advanceTimersByTime(500));
}

function clearStageOne(): void {
  for (const direction of STAGE_ONE_SOLUTION) {
    moveAndFinish(direction);
  }
}

function startStageOneFromStoredProgress(): void {
  window.localStorage.setItem(
    PROGRESS_STORAGE_KEY,
    encodeProgress(createInitialProgress()),
  );
  render(<Home />);
  fireEvent.click(screen.getByRole("button", { name: "続きから" }));
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: originalMatchMedia,
  });
  window.localStorage.clear();
});

describe("stage clear application flow", () => {
  it("persists logical clear immediately and opens the result after 400ms", () => {
    startStageOneFromStoredProgress();

    for (const direction of STAGE_ONE_SOLUTION.slice(0, -1)) {
      moveAndFinish(direction);
    }
    fireEvent.click(directionButton(STAGE_ONE_SOLUTION.at(-1) as Direction));

    const persisted = JSON.parse(
      window.localStorage.getItem(PROGRESS_STORAGE_KEY) ?? "null",
    ) as ProgressV2;
    expect(persisted).toEqual({
      version: 2,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": 8 },
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(399));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));

    const dialog = screen.getByRole("dialog", { name: "ステージクリア" });
    expect(
      within(dialog).getByRole("group", {
        name: "今回8手、自己ベスト8手、ベスト更新",
      }),
    ).toBeInTheDocument();
    expect(document.activeElement).toBe(
      within(dialog).getByRole("button", { name: "次のステージ" }),
    );

    fireEvent.click(
      within(dialog).getByRole("button", { name: "次のステージ" }),
    );
    expect(
      screen.getByRole("heading", { name: "ステージ 2" }),
    ).toBeInTheDocument();
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
  });

  it("supports replay and returning to the unlocked stage selection", () => {
    startStageOneFromStoredProgress();
    clearStageOne();

    fireEvent.click(screen.getByRole("button", { name: "もう一度" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    expect(screen.getByRole("status")).toHaveTextContent(
      "猫を動かしてください",
    );

    clearStageOne();
    fireEvent.click(screen.getByRole("button", { name: "ステージ選択" }));

    expect(
      screen.getByRole("heading", { name: "ステージをえらぶ" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "ステージ1、クリア済み、ベスト8手",
      }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "ステージ2、いまのステージ" }),
    ).toBeEnabled();
  });

  it("opens the dialog in the capture tick when reduced motion is requested", () => {
    const mediaQuery = {
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => mediaQuery),
    });
    startStageOneFromStoredProgress();

    for (const direction of STAGE_ONE_SOLUTION) {
      fireEvent.click(directionButton(direction));
    }

    expect(
      screen.getByRole("dialog", { name: "ステージクリア" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "captured",
    );
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-input-locked",
      "false",
    );
  });

  it("routes the final-stage primary action to game clear", () => {
    const completedStages = LEVELS.map((level) => level.id);
    const progress: ProgressV2 = {
      version: 2,
      highestUnlocked: 10,
      completed: completedStages,
      bestMovesByStage: Object.fromEntries(
        LEVELS.map((level) => [level.id, level.optimalMoves]),
      ),
    };
    const state: GameAppState = {
      screen: "play",
      session: progressSession(progress, 9),
      saveFailureNoticeVisible: false,
    };
    const dispatched = vi.fn();
    const completion: StageCompletionResult = {
      moves: 36,
      bestMoves: 36,
      isNewBest: true,
    };
    const onStageCleared = vi.fn(() => completion);

    function FinalStageHarness() {
      const [currentState, setCurrentState] = useState(state);

      function dispatch(action: GameAppAction): void {
        dispatched(action);
        setCurrentState((previous) => gameAppReducer(previous, action));
      }

      return (
        <GameScreen
          dispatch={dispatch}
          onStageCleared={onStageCleared}
          state={currentState}
        />
      );
    }

    render(<FinalStageHarness />);

    for (const direction of STAGE_TEN_SOLUTION) {
      moveAndFinish(direction);
    }

    expect(onStageCleared).toHaveBeenCalledOnce();
    const gameClear = screen.getByRole("button", { name: "ゲームクリアへ" });
    fireEvent.click(gameClear);
    expect(dispatched).toHaveBeenCalledWith({
      type: "showGameClear",
      gameState: expect.objectContaining({
        phase: "gameCleared",
        stageIndex: 9,
        turnCount: 36,
      }),
    });
    screen.getByRole("heading", {
      name: "ゲームクリア",
    });
  });

  it("keeps a same-tick save failure visible above the reduced-motion result", () => {
    const mediaQuery = {
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => mediaQuery),
    });
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      encodeProgress(createInitialProgress()),
    );
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "続きから" }));

    for (const direction of STAGE_ONE_SOLUTION) {
      fireEvent.click(directionButton(direction));
    }

    expect(
      screen.getByRole("dialog", { name: "ステージクリア" }),
    ).toBeInTheDocument();
    const saveFailureNotice = screen.getByTestId("save-failure-notice");
    expect(saveFailureNotice).toHaveAttribute(
      "data-layer-priority",
      "above-dialog",
    );
    expect(saveFailureNotice).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.getByText("保存できません。続けて遊べます"),
    ).toBeInTheDocument();
    const liveRegions = screen.getAllByRole("status");
    expect(liveRegions).toHaveLength(1);
    expect(liveRegions[0]).toHaveAttribute("aria-live", "polite");
    expect(liveRegions[0]).toHaveAttribute("aria-atomic", "true");
    expect(liveRegions[0]).toHaveTextContent(
      "保存できません。続けて遊べます",
    );
    expect(liveRegions[0]).toHaveTextContent("猫がネズミを捕まえました");
  });

  it("shows a persistence failure only once while memory play continues", () => {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      encodeProgress(createInitialProgress()),
    );
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    render(<Home />);
    fireEvent.click(screen.getByRole("button", { name: "続きから" }));

    clearStageOne();
    expect(
      screen.getByText("保存できません。続けて遊べます"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "もう一度" }));
    expect(
      screen.queryByText("保存できません。続けて遊べます"),
    ).not.toBeInTheDocument();

    clearStageOne();
    expect(
      screen.queryByText("保存できません。続けて遊べます"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "ステージクリア" }),
    ).toBeInTheDocument();
  });
});
