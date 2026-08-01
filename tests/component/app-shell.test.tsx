import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GameScreen } from "@/app/game-app";
import {
  createInitialGameAppState,
  gameAppReducer,
  type GameAppState,
} from "@/app/game-screen-state";
import Home from "@/app/page";
import { createInitialState, LEVELS, type ProgressV1 } from "@/lib/game";
import {
  createInitialProgress,
  encodeProgress,
  PROGRESS_STORAGE_KEY,
  type ProgressSession,
} from "@/lib/storage";

const ORIGINAL_VIEWPORT = {
  height: window.innerHeight,
  width: window.innerWidth,
};

function setViewport(width: number, height: number): void {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: width,
  });
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    value: height,
  });
  window.dispatchEvent(new Event("resize"));
}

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
    setViewport(ORIGINAL_VIEWPORT.width, ORIGINAL_VIEWPORT.height);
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
      screen.getByRole("main", { name: "猫とネズミのゲーム" }),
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

  it("uses the canonical heading scale and mobile Help dialog contract", async () => {
    setViewport(1440, 900);
    const titleState: GameAppState = {
      screen: "title",
      session: readySession(createInitialProgress()),
      saveFailureNoticeVisible: false,
    };
    const desktop = render(
      <GameScreen dispatch={vi.fn()} state={titleState} />,
    );

    expect(
      screen.getByRole("heading", {
        name: "猫とネズミの おいかけっこ",
      }),
    ).toHaveAttribute("data-scale", "2");
    const desktopIllustration = desktop.container.querySelector(
      '[data-figma-node-id="110:312"]',
    );
    expect(desktopIllustration).toHaveAttribute("data-scale", "2");
    expect(
      desktopIllustration?.querySelectorAll("[data-kind]"),
    ).toHaveLength(7);
    expect(
      desktopIllustration?.querySelectorAll("[data-character]"),
    ).toHaveLength(2);
    desktop.unmount();

    setViewport(390, 844);
    render(<GameScreen dispatch={vi.fn()} state={titleState} />);
    const heading = screen.getByRole("heading", {
      name: "猫とネズミの おいかけっこ",
    });
    const helpTrigger = screen.getByRole("button", { name: "遊び方" });

    expect(heading).toHaveAttribute("data-heading", "title");
    expect(heading).toHaveAttribute("data-scale", "1");
    const mobileIllustration = document.querySelector(
      '[data-figma-node-id="111:756"]',
    );
    expect(mobileIllustration).toHaveAttribute("data-scale", "1");
    expect(
      mobileIllustration?.querySelectorAll("[data-kind]"),
    ).toHaveLength(9);
    expect(
      mobileIllustration?.querySelector('[data-character="cat"]'),
    ).toHaveStyle({ left: "32px" });
    expect(
      mobileIllustration?.querySelector('[data-character="mouse"]'),
    ).toHaveStyle({ left: "224px" });
    expect(
      screen.getByRole("button", { name: "ゲームを始める" }),
    ).toHaveAttribute("data-variant", "primary");
    expect(helpTrigger).toHaveAttribute("data-variant", "secondary");

    helpTrigger.focus();
    fireEvent.click(helpTrigger);
    expect(screen.getByRole("dialog", { name: "あそびかた" })).toHaveAttribute(
      "data-dialog-layout",
      "mobile",
    );
    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: "Escape",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(helpTrigger);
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
        name: "ステージ1、クリア済み、ベスト3手",
      }),
    ).toHaveAttribute("data-figma-node-id", "87:7568");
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

  it("cancels reset with Escape, restores focus, and confirms reset to title", async () => {
    setViewport(390, 844);
    const progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": 3 },
    };
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, encodeProgress(progress));
    render(<Home />);

    await screen.findByRole("heading", { name: "ステージをえらぶ" });
    const trigger = screen.getByRole("button", { name: "進捗をリセット" });
    trigger.focus();
    fireEvent.click(trigger);

    const firstDialog = screen.getByRole("dialog", {
      name: "進行をリセット？",
    });
    expect(firstDialog).toHaveAttribute("data-dialog-layout", "mobile");
    expect(document.activeElement).toBe(
      within(firstDialog).getByRole("button", { name: "キャンセル" }),
    );

    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: "Escape",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(progress),
    );

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "リセット" }));

    expect(
      screen.getByRole("heading", {
        name: "猫とネズミの おいかけっこ",
      }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(createInitialProgress()),
    );
  });

  it("opens Help from play and disables every game input behind it", () => {
    const state: GameAppState = {
      screen: "play",
      session: {
        ...readySession(createInitialProgress()),
        selectedStageIndex: 0,
      },
      saveFailureNoticeVisible: false,
    };
    render(<GameScreen dispatch={vi.fn()} state={state} />);

    const helpTrigger = screen.getByRole("button", {
      name: "遊び方を開く",
    });
    helpTrigger.focus();
    fireEvent.click(helpTrigger);

    expect(
      screen.getByRole("dialog", { name: "あそびかた" }),
    ).toBeInTheDocument();
    for (const button of within(
      screen.getByRole("group", { name: "方向操作" }),
    ).getAllByRole("button")) {
      expect(button).toBeDisabled();
    }
    expect(helpTrigger).toBeDisabled();
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");

    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: "ArrowRight",
    });
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: "Escape",
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(helpTrigger).toBeEnabled();
    expect(document.activeElement).toBe(helpTrigger);
  });

  it("restores completed saved progress directly into game clear", () => {
    const initialized = gameAppReducer(createInitialGameAppState(), {
      type: "sessionInitialized",
      session: readySession(completedProgress()),
    });

    expect(initialized.screen).toBe("gameClear");

    render(<GameScreen dispatch={vi.fn()} state={initialized} />);
    expect(
      screen.getByRole("heading", { name: "ゲームクリア" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "猫がネズミを捕まえ、全10ステージをクリアしました。",
    );
    expect(
      screen.getByRole("button", { name: "ステージ1から遊ぶ" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "ステージ選択へ戻る" }),
    ).toBeInTheDocument();
  });

  it("returns from restored game clear without offering Continue", async () => {
    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      encodeProgress(completedProgress()),
    );
    render(<Home />);

    await screen.findByRole("heading", {
      name: "ゲームクリア",
    });

    fireEvent.click(
      screen.getByRole("button", { name: "ステージ選択へ戻る" }),
    );
    screen.getByRole("heading", {
      name: "ステージをえらぶ",
    });
    expect(
      screen.queryByRole("button", { name: "続きから" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "ステージ10、クリア済み、ベスト30手",
      }),
    ).toBeEnabled();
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
      saveFailureNoticeVisible: false,
    };

    expect(
      gameAppReducer(state, { type: "startStage", stageIndex: 1 }),
    ).toBe(state);
    expect(
      gameAppReducer(state, {
        type: "showGameClear",
        gameState: createInitialState(LEVELS, LEVELS.length - 1),
      }),
    ).toBe(state);
  });

  it("replaces an initialized progress session without changing screens", () => {
    const initial: GameAppState = {
      screen: "play",
      session: readySession(createInitialProgress()),
      saveFailureNoticeVisible: false,
    };
    const completed = readySession({
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": 3 },
    });

    expect(
      gameAppReducer(initial, { type: "replaceSession", session: completed }),
    ).toEqual({
      screen: "play",
      session: completed,
      saveFailureNoticeVisible: false,
    });
    expect(
      gameAppReducer(initial, {
        type: "replaceSession",
        session: createInitialGameAppState().session,
      }),
    ).toBe(initial);
  });

  it("shows a save failure once and clears it on a destination action", () => {
    const initial = gameAppReducer(createInitialGameAppState(), {
      type: "sessionInitialized",
      session: readySession(createInitialProgress()),
      showSaveFailureNotice: true,
    });
    expect(initial.saveFailureNoticeVisible).toBe(true);

    const sameSession = gameAppReducer(initial, {
      type: "replaceSession",
      session: initial.session,
    });
    expect(sameSession.saveFailureNoticeVisible).toBe(true);
    expect(
      gameAppReducer(sameSession, { type: "clearSaveFailureNotice" })
        .saveFailureNoticeVisible,
    ).toBe(false);
    expect(
      gameAppReducer(sameSession, { type: "startStage", stageIndex: 0 })
        .saveFailureNoticeVisible,
    ).toBe(false);
  });

  it("reduces reset cancellation and confirmed reset as explicit state transitions", () => {
    const stageSelect: GameAppState = {
      screen: "stageSelect",
      session: readySession(createInitialProgress()),
      saveFailureNoticeVisible: false,
    };
    const requested = gameAppReducer(stageSelect, {
      type: "requestProgressReset",
    });
    expect(requested.session.resetConfirmationOpen).toBe(true);

    const canceled = gameAppReducer(requested, {
      type: "cancelProgressReset",
    });
    expect(canceled.session.resetConfirmationOpen).toBe(false);

    const resetSession = readySession(createInitialProgress());
    expect(
      gameAppReducer(requested, {
        type: "progressResetConfirmed",
        session: resetSession,
      }),
    ).toEqual({
      screen: "title",
      session: resetSession,
      saveFailureNoticeVisible: false,
    });
  });
});
