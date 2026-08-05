import { LEVEL_IDS, LEVELS } from "./levels";
import { assertGameState } from "./engine";
import {
  GameInvariantError,
  type GameState,
  type LevelDefinition,
  type LevelId,
  type ProgressV2,
} from "./types";

function progressError(message: string): never {
  throw new GameInvariantError("INCOMPLETE_PROGRESS", message);
}

export function assertProgress(
  levels: readonly LevelDefinition[],
  progress: ProgressV2,
): void {
  if (progress.version !== 2 || levels.length === 0) {
    progressError("Progress version or level registry is invalid.");
  }

  if (
    !Number.isInteger(progress.highestUnlocked) ||
    progress.highestUnlocked < 1 ||
    progress.highestUnlocked > levels.length
  ) {
    progressError("highestUnlocked is outside the level registry.");
  }

  const registryIds = levels.map((level) => level.id);
  const completed = new Set<LevelId>();
  for (const id of progress.completed) {
    if (!registryIds.includes(id) || completed.has(id)) {
      progressError("Completed stages must be unique members of the level registry.");
    }
    completed.add(id);
  }

  let prefixLength = 0;
  while (prefixLength < registryIds.length && completed.has(registryIds[prefixLength] as LevelId)) {
    prefixLength += 1;
  }
  if (prefixLength !== completed.size) {
    progressError("Completed stages must form a continuous prefix.");
  }

  const expectedHighest = Math.min(prefixLength + 1, levels.length);
  if (progress.highestUnlocked !== expectedHighest) {
    progressError("highestUnlocked does not match the completed stage prefix.");
  }

  const bestEntries = Object.entries(progress.bestMovesByStage);
  if (bestEntries.length !== completed.size) {
    progressError("Every completed stage must have exactly one best move count.");
  }

  for (const [rawId, moves] of bestEntries) {
    const id = rawId as LevelId;
    const level = levels.find((candidate) => candidate.id === id);
    if (
      !completed.has(id) ||
      level === undefined ||
      !Number.isInteger(moves) ||
      (moves as number) < level.optimalMoves
    ) {
      progressError("Best move counts must be valid for completed stages.");
    }
  }
}

export function completeStage(
  levels: readonly LevelDefinition[],
  progress: ProgressV2,
  clearedState: GameState,
): ProgressV2 {
  assertGameState(levels, clearedState);
  assertProgress(levels, progress);

  if (clearedState.phase !== "stageCleared") {
    throw new GameInvariantError(
      "INVALID_PHASE_STATE",
      "Only a stage-cleared state may update progress.",
    );
  }

  if (clearedState.stageIndex + 1 > progress.highestUnlocked) {
    progressError("A locked stage cannot be completed.");
  }

  const level = levels[clearedState.stageIndex];
  if (level === undefined) {
    throw new GameInvariantError("INVALID_STAGE_INDEX", "The cleared stage is missing.");
  }

  const completedSet = new Set(progress.completed);
  completedSet.add(level.id);
  const completed = levels
    .map((candidate) => candidate.id)
    .filter((id) => completedSet.has(id));
  const previousBest = progress.bestMovesByStage[level.id];
  const bestMovesByStage: Partial<Record<LevelId, number>> = {
    ...progress.bestMovesByStage,
    [level.id]:
      previousBest === undefined
        ? clearedState.turnCount
        : Math.min(previousBest, clearedState.turnCount),
  };
  const nextProgress: ProgressV2 = {
    version: 2,
    highestUnlocked: Math.min(completed.length + 1, levels.length),
    completed,
    bestMovesByStage,
  };
  assertProgress(levels, nextProgress);
  return nextProgress;
}

export function enterGameCleared(state: GameState, progress: ProgressV2): GameState {
  assertGameState(LEVELS, state);
  assertProgress(LEVELS, progress);

  if (state.phase !== "stageCleared" || state.stageIndex !== LEVEL_IDS.length - 1) {
    throw new GameInvariantError(
      "INVALID_PHASE_STATE",
      "Game clear requires the cleared final stage.",
    );
  }

  const completed = new Set(progress.completed);
  if (LEVEL_IDS.some((id) => !completed.has(id))) {
    progressError("Game clear requires all ten stages to be complete.");
  }

  return { ...state, phase: "gameCleared" };
}
