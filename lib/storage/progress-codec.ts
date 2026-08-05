import type {
  LevelDefinition,
  LevelId,
  ProgressDecodeResult,
  ProgressV2,
} from "../game/types";

export const PROGRESS_STORAGE_KEY = "chase-game:progress:v2";
export const LEGACY_PROGRESS_STORAGE_KEY = "chase-game:progress:v1";

export const INITIAL_PROGRESS: Readonly<ProgressV2> = Object.freeze({
  version: 2,
  highestUnlocked: 1,
  completed: Object.freeze([]) as unknown as LevelId[],
  bestMovesByStage: Object.freeze({}),
});

export function createInitialProgress(): ProgressV2 {
  return {
    version: 2,
    highestUnlocked: 1,
    completed: [],
    bestMovesByStage: {},
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIntegerInRange(value: unknown, minimum: number, maximum: number): value is number {
  return Number.isInteger(value) && Number(value) >= minimum && Number(value) <= maximum;
}

function invalidResult(): ProgressDecodeResult {
  return {
    progress: createInitialProgress(),
    recoveredFromInvalid: true,
  };
}

function parseProgress(
  value: unknown,
  levels: readonly LevelDefinition[],
): ProgressV2 | null {
  if (!isRecord(value) || value.version !== 2) {
    return null;
  }

  if (!isIntegerInRange(value.highestUnlocked, 1, levels.length)) {
    return null;
  }

  if (!Array.isArray(value.completed) || !isRecord(value.bestMovesByStage)) {
    return null;
  }

  const levelById = new Map<LevelId, LevelDefinition>(
    levels.map((level) => [level.id, level]),
  );
  const completed = value.completed;
  const completedIds = new Set<LevelId>();

  for (const id of completed) {
    if (typeof id !== "string" || !levelById.has(id as LevelId)) {
      return null;
    }

    const levelId = id as LevelId;
    if (completedIds.has(levelId)) {
      return null;
    }
    completedIds.add(levelId);
  }

  const canonicalCompleted = levels
    .map((level) => level.id)
    .filter((id) => completedIds.has(id));

  // A completed stage requires every preceding stage to be completed.
  for (let index = 0; index < canonicalCompleted.length; index += 1) {
    if (canonicalCompleted[index] !== levels[index]?.id) {
      return null;
    }
  }

  const expectedHighestUnlocked = Math.min(canonicalCompleted.length + 1, levels.length);
  if (value.highestUnlocked !== expectedHighestUnlocked) {
    return null;
  }

  const bestMoveEntries = Object.entries(value.bestMovesByStage);
  if (bestMoveEntries.length !== canonicalCompleted.length) {
    return null;
  }

  const bestMovesByStage: Partial<Record<LevelId, number>> = {};
  for (const [rawId, moves] of bestMoveEntries) {
    const id = rawId as LevelId;
    const level = levelById.get(id);
    if (
      !level ||
      !completedIds.has(id) ||
      !Number.isInteger(moves) ||
      Number(moves) < 1 ||
      Number(moves) < level.optimalMoves
    ) {
      return null;
    }
    bestMovesByStage[id] = Number(moves);
  }

  for (const id of canonicalCompleted) {
    if (!Object.hasOwn(bestMovesByStage, id)) {
      return null;
    }
  }

  return {
    version: 2,
    highestUnlocked: value.highestUnlocked,
    completed: canonicalCompleted,
    bestMovesByStage,
  };
}

export function decodeProgress(
  raw: string | null,
  levels: readonly LevelDefinition[],
): ProgressDecodeResult {
  if (raw === null) {
    return {
      progress: createInitialProgress(),
      recoveredFromInvalid: false,
    };
  }

  try {
    const progress = parseProgress(JSON.parse(raw) as unknown, levels);
    return progress
      ? { progress, recoveredFromInvalid: false }
      : invalidResult();
  } catch {
    return invalidResult();
  }
}

function compareLevelIds(left: LevelId, right: LevelId): number {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

export function encodeProgress(progress: ProgressV2): string {
  const completed = [...progress.completed].sort(compareLevelIds);
  const bestMovesByStage: Partial<Record<LevelId, number>> = {};

  for (const id of completed) {
    bestMovesByStage[id] = progress.bestMovesByStage[id];
  }

  return JSON.stringify({
    version: 2,
    highestUnlocked: progress.highestUnlocked,
    completed,
    bestMovesByStage,
  });
}
