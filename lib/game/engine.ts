import { movePosition, positionsEqual } from "./directions";
import { chooseEnemyMoveOnBoard } from "./enemy-ai";
import { isWalkablePosition, parseLevel, type ParsedLevel } from "./map";
import {
  GameInvariantError,
  type Direction,
  type GameState,
  type LevelDefinition,
  type Position,
  type TurnResult,
  type TurnSnapshot,
} from "./types";

function assertTurnCount(value: number, context: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new GameInvariantError(
      "INVALID_PHASE_STATE",
      `${context} turn count must be a non-negative integer.`,
    );
  }
}

function assertActorPosition(
  board: ParsedLevel,
  position: Position,
  context: string,
): void {
  if (!isWalkablePosition(board, position)) {
    throw new GameInvariantError(
      "INVALID_ACTOR_POSITION",
      `${context} must be on a walkable integer position inside the board.`,
    );
  }
}

export function assertGameState(
  levels: readonly LevelDefinition[],
  state: GameState,
): void {
  if (
    !Number.isInteger(state.stageIndex) ||
    state.stageIndex < 0 ||
    state.stageIndex >= levels.length
  ) {
    throw new GameInvariantError(
      "INVALID_STAGE_INDEX",
      `Stage index ${state.stageIndex} is outside the level registry.`,
    );
  }

  const level = levels[state.stageIndex];
  if (level === undefined) {
    throw new GameInvariantError("INVALID_STAGE_INDEX", "The stage index has no level definition.");
  }

  const board = parseLevel(level);
  assertActorPosition(board, state.player, "Player");
  assertActorPosition(board, state.enemy, "Enemy");
  assertTurnCount(state.turnCount, "Current state");

  if (state.turnCount !== state.history.length) {
    throw new GameInvariantError(
      "INVALID_PHASE_STATE",
      "Turn count must equal the number of retained turn-start snapshots.",
    );
  }

  const actorsOverlap = positionsEqual(state.player, state.enemy);
  if ((state.phase === "playing" && actorsOverlap) || (state.phase !== "playing" && !actorsOverlap)) {
    throw new GameInvariantError(
      "INVALID_PHASE_STATE",
      "Actor overlap does not match the current game phase.",
    );
  }

  if (state.phase === "gameCleared" && state.stageIndex !== levels.length - 1) {
    throw new GameInvariantError(
      "INVALID_PHASE_STATE",
      "Only the final stage may enter the game-cleared phase.",
    );
  }

  state.history.forEach((snapshot, index) => {
    assertActorPosition(board, snapshot.player, `History ${index} player`);
    assertActorPosition(board, snapshot.enemy, `History ${index} enemy`);
    assertTurnCount(snapshot.turnCount, `History ${index}`);
    if (
      snapshot.phase !== "playing" ||
      snapshot.turnCount !== index ||
      positionsEqual(snapshot.player, snapshot.enemy)
    ) {
      throw new GameInvariantError(
        "INVALID_PHASE_STATE",
        `History ${index} is not a chronological turn-start snapshot.`,
      );
    }
  });
}

export function createInitialState(
  levels: readonly LevelDefinition[],
  stageIndex: number,
): GameState {
  if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex >= levels.length) {
    throw new GameInvariantError(
      "INVALID_STAGE_INDEX",
      `Stage index ${stageIndex} is outside the level registry.`,
    );
  }

  const level = levels[stageIndex];
  if (level === undefined) {
    throw new GameInvariantError("INVALID_STAGE_INDEX", "The stage index has no level definition.");
  }
  const board = parseLevel(level);
  const state: GameState = {
    stageIndex,
    player: { ...board.playerStart },
    enemy: { ...board.enemyStart },
    turnCount: 0,
    phase: "playing",
    history: [],
  };
  assertGameState(levels, state);
  return state;
}

export function resolveTurn(
  levels: readonly LevelDefinition[],
  state: GameState,
  direction: Direction,
): TurnResult {
  assertGameState(levels, state);

  if (state.phase !== "playing") {
    return { state, consumedTurn: false, events: [] };
  }

  const level = levels[state.stageIndex];
  if (level === undefined) {
    throw new GameInvariantError("INVALID_STAGE_INDEX", "The stage index has no level definition.");
  }
  const board = parseLevel(level);
  const playerAfterMove = movePosition(state.player, direction);

  if (!isWalkablePosition(board, playerAfterMove)) {
    return {
      state,
      consumedTurn: false,
      events: [{ type: "invalidMove", direction }],
    };
  }

  const snapshot: TurnSnapshot = {
    player: { ...state.player },
    enemy: { ...state.enemy },
    turnCount: state.turnCount,
    phase: "playing",
  };
  const playerMoved = {
    type: "playerMoved" as const,
    from: { ...state.player },
    to: { ...playerAfterMove },
  };

  if (positionsEqual(playerAfterMove, state.enemy)) {
    const nextState: GameState = {
      ...state,
      player: { ...playerAfterMove },
      enemy: { ...state.enemy },
      turnCount: state.turnCount + 1,
      phase: "stageCleared",
      history: [...state.history, snapshot],
    };
    assertGameState(levels, nextState);

    return {
      state: nextState,
      consumedTurn: true,
      events: [playerMoved, { type: "captured", at: { ...playerAfterMove } }],
    };
  }

  const enemyAfterMove = chooseEnemyMoveOnBoard(board, playerAfterMove, state.enemy);
  const nextState: GameState = {
    ...state,
    player: { ...playerAfterMove },
    enemy: { ...enemyAfterMove },
    turnCount: state.turnCount + 1,
    phase: "playing",
    history: [...state.history, snapshot],
  };
  assertGameState(levels, nextState);

  return {
    state: nextState,
    consumedTurn: true,
    events: positionsEqual(enemyAfterMove, state.enemy)
      ? [playerMoved, { type: "enemyStayed", at: { ...state.enemy } }]
      : [
          playerMoved,
          {
            type: "enemyMoved",
            from: { ...state.enemy },
            to: { ...enemyAfterMove },
          },
        ],
  };
}

export function undoTurn(state: GameState): GameState {
  if (state.phase !== "playing" || state.history.length === 0) {
    return state;
  }

  const snapshot = state.history[state.history.length - 1];
  if (snapshot === undefined) {
    return state;
  }

  return {
    stageIndex: state.stageIndex,
    player: { ...snapshot.player },
    enemy: { ...snapshot.enemy },
    turnCount: snapshot.turnCount,
    phase: snapshot.phase,
    history: state.history.slice(0, -1),
  };
}

export function restartStage(
  levels: readonly LevelDefinition[],
  state: GameState,
): GameState {
  assertGameState(levels, state);
  return createInitialState(levels, state.stageIndex);
}
