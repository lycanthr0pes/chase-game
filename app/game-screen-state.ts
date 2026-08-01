import { LEVELS, type GameState } from "@/lib/game";
import {
  cancelProgressReset as cancelProgressResetSession,
  createLoadingProgressSession,
  requestProgressReset,
  selectStage,
  type ProgressSession,
} from "@/lib/storage";

export type GameScreen =
  | "loading"
  | "title"
  | "stageSelect"
  | "play"
  | "gameClear";

export interface GameAppState {
  screen: GameScreen;
  session: ProgressSession;
  saveFailureNoticeVisible: boolean;
}

export type GameAppAction =
  | {
      type: "sessionInitialized";
      session: ProgressSession;
      showSaveFailureNotice?: boolean;
    }
  | {
      type: "replaceSession";
      session: ProgressSession;
      showSaveFailureNotice?: boolean;
    }
  | { type: "startStage"; stageIndex: number }
  | { type: "showStageSelect" }
  | { type: "showGameClear"; gameState: GameState }
  | { type: "requestProgressReset" }
  | { type: "cancelProgressReset" }
  | {
      type: "progressResetConfirmed";
      session: ProgressSession;
      showSaveFailureNotice?: boolean;
    }
  | { type: "clearSaveFailureNotice" };

export function createInitialGameAppState(): GameAppState {
  return {
    screen: "loading",
    session: createLoadingProgressSession(),
    saveFailureNoticeVisible: false,
  };
}

function canStartStage(session: ProgressSession, stageIndex: number): boolean {
  return (
    session.progressStatus !== "loading" &&
    Number.isInteger(stageIndex) &&
    stageIndex >= 0 &&
    stageIndex < LEVELS.length &&
    stageIndex < session.progress.highestUnlocked
  );
}

function hasCompletedEveryStage(session: ProgressSession): boolean {
  const completed = new Set(session.progress.completed);
  return LEVELS.every((level) => completed.has(level.id));
}

export function gameAppReducer(
  state: GameAppState,
  action: GameAppAction,
): GameAppState {
  switch (action.type) {
    case "sessionInitialized": {
      if (action.session.progressStatus === "loading") {
        return state;
      }

      return {
        session: action.session,
        screen: action.session.isFirstVisit
          ? "title"
          : hasCompletedEveryStage(action.session)
            ? "gameClear"
            : "stageSelect",
        saveFailureNoticeVisible: action.showSaveFailureNotice ?? false,
      };
    }
    case "replaceSession": {
      if (action.session.progressStatus === "loading") {
        return state;
      }

      return {
        ...state,
        session: action.session,
        saveFailureNoticeVisible:
          state.saveFailureNoticeVisible ||
          (action.showSaveFailureNotice ?? false),
      };
    }
    case "startStage": {
      if (!canStartStage(state.session, action.stageIndex)) {
        return state;
      }

      return {
        screen: "play",
        session: selectStage(state.session, action.stageIndex),
        saveFailureNoticeVisible: false,
      };
    }
    case "showStageSelect": {
      if (state.session.progressStatus === "loading") {
        return state;
      }

      return {
        screen: "stageSelect",
        session: selectStage(state.session, null),
        saveFailureNoticeVisible: false,
      };
    }
    case "showGameClear": {
      if (
        !hasCompletedEveryStage(state.session) ||
        action.gameState.phase !== "gameCleared" ||
        action.gameState.stageIndex !== LEVELS.length - 1
      ) {
        return state;
      }

      return {
        screen: "gameClear",
        session: selectStage(state.session, null),
        saveFailureNoticeVisible: false,
      };
    }
    case "requestProgressReset": {
      if (
        state.session.progressStatus === "loading" ||
        state.screen !== "stageSelect"
      ) {
        return state;
      }

      return {
        ...state,
        session: requestProgressReset(state.session),
      };
    }
    case "cancelProgressReset": {
      if (!state.session.resetConfirmationOpen) {
        return state;
      }

      return {
        ...state,
        session: cancelProgressResetSession(state.session),
      };
    }
    case "progressResetConfirmed": {
      if (action.session.progressStatus === "loading") {
        return state;
      }

      return {
        screen: "title",
        session: action.session,
        saveFailureNoticeVisible: action.showSaveFailureNotice ?? false,
      };
    }
    case "clearSaveFailureNotice":
      return state.saveFailureNoticeVisible
        ? { ...state, saveFailureNoticeVisible: false }
        : state;
  }
}
