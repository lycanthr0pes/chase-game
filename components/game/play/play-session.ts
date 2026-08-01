import {
  createInitialState,
  isInside,
  movePosition,
  parseLevel,
  resolveTurn,
  restartStage,
  undoTurn,
  type Direction,
  type GameState,
  type LevelDefinition,
  type Position,
  type TurnEvent,
} from "@/lib/game";
import {
  createIdlePresentation,
  createTurnPresentationPlan,
  deriveInitialFacings,
  reconstructFacings,
  type CharacterFacings,
  type PresentationState,
  type PresentationTimeline,
} from "@/lib/visual";

export type PlayOutcome =
  | "ready"
  | "invalidMove"
  | "enemyMoved"
  | "enemyStayed"
  | "captured"
  | "undo"
  | "restart";

export interface PlaySession {
  game: GameState;
  presentation: PresentationState;
  facings: CharacterFacings;
  epoch: number;
  outcome: PlayOutcome;
  blockedPosition: Position | null;
}

export interface PlayInputGate {
  inputLocked: boolean;
  canMove: boolean;
  canUndo: boolean;
  canRestart: boolean;
}

export type PlaySessionAction =
  | {
      type: "move";
      direction: Direction;
      reducedMotion?: boolean;
    }
  | { type: "undo" }
  | { type: "restart" }
  | { type: "presentationFrame"; presentation: PresentationState };

export type PlayTransitionStatus = "applied" | "invalid" | "ignored";

export interface PlaySessionTransition {
  session: PlaySession;
  status: PlayTransitionStatus;
  events: readonly TurnEvent[];
  timeline: PresentationTimeline | null;
}

function ignoredTransition(session: PlaySession): PlaySessionTransition {
  return {
    session,
    status: "ignored",
    events: [],
    timeline: null,
  };
}

function levelForSession(
  levels: readonly LevelDefinition[],
  session: PlaySession,
): LevelDefinition {
  const level = levels[session.game.stageIndex];
  if (level === undefined) {
    throw new RangeError("Play session stage is outside the level registry.");
  }
  return level;
}

function outcomeForEvents(events: readonly TurnEvent[]): PlayOutcome {
  if (events.length === 1 && events[0]?.type === "invalidMove") {
    return "invalidMove";
  }

  const response = events[1];
  switch (response?.type) {
    case "enemyMoved":
      return "enemyMoved";
    case "enemyStayed":
      return "enemyStayed";
    case "captured":
      return "captured";
    default:
      throw new Error("Turn events do not contain a supported response.");
  }
}

export function createPlaySession(
  levels: readonly LevelDefinition[],
  stageIndex: number,
  epoch = 0,
): PlaySession {
  if (!Number.isInteger(epoch) || epoch < 0) {
    throw new RangeError("Play session epoch must be a non-negative integer.");
  }

  const game = createInitialState(levels, stageIndex);
  const facings = deriveInitialFacings(game.player, game.enemy);

  return {
    game,
    presentation: createIdlePresentation(game, facings, epoch),
    facings,
    epoch,
    outcome: "ready",
    blockedPosition: null,
  };
}

export function getPlayInputGate(session: PlaySession): PlayInputGate {
  const isPlaying = session.game.phase === "playing";
  const inputLocked = session.presentation.inputLocked;

  return {
    inputLocked,
    canMove: isPlaying && !inputLocked,
    canUndo:
      isPlaying && !inputLocked && session.game.history.length > 0,
    canRestart: isPlaying && !inputLocked,
  };
}

function moveSession(
  levels: readonly LevelDefinition[],
  session: PlaySession,
  direction: Direction,
  reducedMotion: boolean,
): PlaySessionTransition {
  if (!getPlayInputGate(session).canMove) {
    return ignoredTransition(session);
  }

  const turn = resolveTurn(levels, session.game, direction);
  const plan = createTurnPresentationPlan(
    session.game,
    turn.events,
    session.facings,
    session.epoch,
    reducedMotion,
  );
  const firstFrame = plan.timeline.frames[0];
  if (firstFrame === undefined) {
    throw new Error("A presentation timeline must contain an initial frame.");
  }

  const outcome = outcomeForEvents(turn.events);
  const blockedPosition =
    outcome === "invalidMove"
      ? (() => {
          const board = parseLevel(levelForSession(levels, session));
          const attemptedPosition = movePosition(session.game.player, direction);

          return isInside(board, attemptedPosition)
            ? attemptedPosition
            : null;
        })()
      : null;

  return {
    session: {
      game: turn.state,
      presentation: firstFrame.state,
      facings: plan.facings,
      epoch: session.epoch,
      outcome,
      blockedPosition,
    },
    status: turn.consumedTurn ? "applied" : "invalid",
    events: turn.events,
    timeline: plan.timeline,
  };
}

function undoSession(
  levels: readonly LevelDefinition[],
  session: PlaySession,
): PlaySessionTransition {
  if (!getPlayInputGate(session).canUndo) {
    return ignoredTransition(session);
  }

  const game = undoTurn(session.game);
  if (game === session.game) {
    return ignoredTransition(session);
  }

  const board = parseLevel(levelForSession(levels, session));
  const facings = reconstructFacings(
    board.playerStart,
    board.enemyStart,
    game.history,
    game,
  );

  return {
    session: {
      game,
      presentation: createIdlePresentation(game, facings, session.epoch),
      facings,
      epoch: session.epoch,
      outcome: "undo",
      blockedPosition: null,
    },
    status: "applied",
    events: [],
    timeline: null,
  };
}

function restartSession(
  levels: readonly LevelDefinition[],
  session: PlaySession,
): PlaySessionTransition {
  if (!getPlayInputGate(session).canRestart) {
    return ignoredTransition(session);
  }

  const game = restartStage(levels, session.game);
  const facings = deriveInitialFacings(game.player, game.enemy);
  const epoch = session.epoch + 1;

  return {
    session: {
      game,
      presentation: createIdlePresentation(game, facings, epoch),
      facings,
      epoch,
      outcome: "restart",
      blockedPosition: null,
    },
    status: "applied",
    events: [],
    timeline: null,
  };
}

function applyPresentationFrame(
  session: PlaySession,
  presentation: PresentationState,
): PlaySessionTransition {
  if (presentation.epoch !== session.epoch) {
    return ignoredTransition(session);
  }

  return {
    session: {
      ...session,
      presentation,
      blockedPosition:
        presentation.phase === "blocked"
          ? session.blockedPosition
          : null,
    },
    status: "applied",
    events: [],
    timeline: null,
  };
}

export function reducePlaySession(
  levels: readonly LevelDefinition[],
  session: PlaySession,
  action: PlaySessionAction,
): PlaySessionTransition {
  switch (action.type) {
    case "move":
      return moveSession(
        levels,
        session,
        action.direction,
        action.reducedMotion ?? false,
      );
    case "undo":
      return undoSession(levels, session);
    case "restart":
      return restartSession(levels, session);
    case "presentationFrame":
      return applyPresentationFrame(session, action.presentation);
  }
}
