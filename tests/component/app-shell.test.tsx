import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GameScreen } from "@/app/game-app";
import {
  createInitialGameAppState,
  gameAppReducer,
  type GameAppState,
} from "@/app/game-screen-state";
import Home from "@/app/page";
import { LEVELS, type ProgressV1 } from "@/lib/game";
import {
  createInitialProgress,
  encodeProgress,
  PROGRESS_STORAGE_KEY,
  type ProgressSession,
} from "@/lib/storage";

function readySession(progress: ProgressV1): ProgressSession {
  return {
    progressStatus: "ready",
    progress,
    isFirstVisit: false,
    selectedStageIndex: null,
    resetConfirmationOpen: false,
    saveFailureNoticePending: false,
    saveFailureNoticeShown: false,
  };
}

function completedProgress(): ProgressV1 {
  return {
    version: 1,
    highestUnlocked: LEVELS.length,
    completed: LEVELS.map((level) => level.id),
    bestMovesByStage: Object.fromEntries(
      LEVELS.map((level) => [level.id, level.optimalMoves]),
    ),
  };
}

describe("application shell", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps the neutral loading shell free of first-visit actions", () => {
    const state = createInitialGameAppState();

    render(<GameScreen dispatch={vi.fn()} state={state} />);

    expect(screen.getByRole("status")).toHaveTextContent("進捗を読み込み中");
    expect(
      screen.queryByRole("button", { name: "ゲームを始める" }),
    ).not.toBeInTheDocument();
  });

  it("initializes first-visit progress after mount and starts Stage 1", async () => {
    render(<Home />);

    expect(
      screen.getByRole("main", { name: "ゲーム初期化領域" }),
    ).toBeInTheDocument();

    const start = await screen.findByRole("button", {
      name: "ゲームを始める",
    });
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(createInitialProgress()),
    );

    fireEvent.click(start);

    expect(
      screen.getByRole("heading", { name: "ステージ 1" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "猫を動かしてください",
    );
  });

  it("restores returning progress into stage selection and blocks locked stages", async () => {
    const progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": 3 },
    };
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, encodeProgress(progress));

    render(<Home />);

    expect(
      await screen.findByRole("heading", { name: "ステージをえらぶ" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "ステージ1、クリア済み、ベスト3手",
      }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", {
        name: "ステージ2、いまのステージ",
      }),
    ).toHaveAttribute("aria-current", "step");
    expect(
      screen.getByRole("button", { name: "ステージ3、ロック中" }),
    ).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "続きから" }));
    expect(
      screen.getByRole("heading", { name: "ステージ 2" }),
    ).toBeInTheDocument();
  });

  it("returns completed saved progress to stage selection until game clear is explicit", () => {
    const initialized = gameAppReducer(createInitialGameAppState(), {
      type: "sessionInitialized",
      session: readySession(completedProgress()),
    });

    expect(initialized.screen).toBe("stageSelect");

    const gameClear = gameAppReducer(initialized, { type: "showGameClear" });
    expect(gameClear.screen).toBe("gameClear");

    render(<GameScreen dispatch={vi.fn()} state={gameClear} />);
    expect(
      screen.getByRole("heading", { name: "ゲームクリア" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "全10ステージをクリア",
    );
    expect(
      screen.getByRole("button", { name: "ステージ1から遊ぶ" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "ステージ選択へ戻る" }),
    ).toBeInTheDocument();
  });

  it("does not enter locked stages or game clear with incomplete progress", () => {
    const state: GameAppState = {
      screen: "stageSelect",
      session: readySession({
        version: 1,
        highestUnlocked: 1,
        completed: [],
        bestMovesByStage: {},
      }),
    };

    expect(
      gameAppReducer(state, { type: "startStage", stageIndex: 1 }),
    ).toBe(state);
    expect(gameAppReducer(state, { type: "showGameClear" })).toBe(state);
  });
});
