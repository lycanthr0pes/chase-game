import { LEVELS } from "@/lib/game";
import {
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
}

export type GameAppAction =
  | { type: "sessionInitialized"; session: ProgressSession }
  | { type: "startStage"; stageIndex: number }
  | { type: "showStageSelect" }
  | { type: "showGameClear" }
  | { type: "requestProgressReset" };

export function createInitialGameAppState(): GameAppState {
  return {
    screen: "loading",
    session: createLoadingProgressSession(),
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
        screen: action.session.isFirstVisit ? "title" : "stageSelect",
      };
    }
    case "startStage": {
      if (!canStartStage(state.session, action.stageIndex)) {
        return state;
      }

      return {
        screen: "play",
        session: selectStage(state.session, action.stageIndex),
      };
    }
    case "showStageSelect": {
      if (state.session.progressStatus === "loading") {
        return state;
      }

      return {
        screen: "stageSelect",
        session: selectStage(state.session, null),
      };
    }
    case "showGameClear": {
      if (!hasCompletedEveryStage(state.session)) {
        return state;
      }

      return {
        screen: "gameClear",
        session: selectStage(state.session, null),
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
  }
}
