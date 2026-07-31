import { describe, expect, it } from "vitest";

import {
  LEVELS,
  completeStage,
  createInitialState,
  enterGameCleared,
  resolveTurn,
  solveLevel,
  type Direction,
  type GameState,
  type ProgressV1,
} from "@/lib/game";

const QA_DIRECTIONS: readonly (readonly Direction[])[] = [
  ["right", "right", "up"],
  ["right", "right", "down", "down", "left", "left"],
  ["down", "down", "left", "left", "down", "down", "right"],
  ["right", "down", "down", "left", "left", "down", "down", "left", "left", "up"],
  [
    "right",
    "down",
    "down",
    "right",
    "right",
    "down",
    "down",
    "left",
    "left",
    "left",
    "left",
    "up",
    "up",
  ],
  [
    "down",
    "down",
    "down",
    "down",
    "right",
    "right",
    "right",
    "right",
    "up",
    "up",
    "left",
    "left",
    "up",
    "up",
    "right",
    "right",
  ],
];

function clearStage(stageIndex: number, directions: readonly Direction[]): GameState {
  let state = createInitialState(LEVELS, stageIndex);
  for (const direction of directions) {
    state = resolveTurn(LEVELS, state, direction).state;
  }
  return state;
}

describe("stage progression", () => {
  it("unlocks the next stage and records a new best without mutating progress", () => {
    const progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 1,
      completed: [],
      bestMovesByStage: {},
    };
    const before = structuredClone(progress);
    const next = completeStage(LEVELS, progress, clearStage(0, QA_DIRECTIONS[0] ?? []));

    expect(progress).toEqual(before);
    expect(next).toEqual({
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": 3 },
    });
  });

  it("keeps the lower best on deterministic repeat completion", () => {
    const cleared = clearStage(0, QA_DIRECTIONS[0] ?? []);
    const progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": 4 },
    };

    expect(completeStage(LEVELS, progress, cleared)).toEqual({
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": 3 },
    });
    expect(completeStage(LEVELS, progress, cleared)).toEqual(
      completeStage(LEVELS, progress, cleared),
    );
  });

  it("rejects locked-stage completion and incomplete progress", () => {
    const progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 1,
      completed: [],
      bestMovesByStage: {},
    };

    expect(() => completeStage(LEVELS, progress, clearStage(1, QA_DIRECTIONS[1] ?? []))).toThrowError(
      expect.objectContaining({ code: "INCOMPLETE_PROGRESS" }),
    );
    expect(() =>
      completeStage(
        LEVELS,
        {
          ...progress,
          completed: ["stage-02"],
          bestMovesByStage: { "stage-02": 6 },
        },
        clearStage(0, QA_DIRECTIONS[0] ?? []),
      ),
    ).toThrowError(expect.objectContaining({ code: "INCOMPLETE_PROGRESS" }));
  });

  it("requires stageCleared when completing a stage", () => {
    const progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 1,
      completed: [],
      bestMovesByStage: {},
    };

    expect(() => completeStage(LEVELS, progress, createInitialState(LEVELS, 0))).toThrowError(
      expect.objectContaining({ code: "INVALID_PHASE_STATE" }),
    );
  });

  it("enters gameCleared only from cleared Stage 10 with all ten stages complete", () => {
    const solution = solveLevel(LEVELS[9]);
    const clearedFinal = clearStage(9, solution?.directions ?? []);
    const completed = LEVELS.map((level) => level.id);
    const progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 10,
      completed,
      bestMovesByStage: Object.fromEntries(
        LEVELS.map((level) => [level.id, level.optimalMoves]),
      ),
    };

    expect(enterGameCleared(clearedFinal, progress)).toEqual({
      ...clearedFinal,
      phase: "gameCleared",
    });
    const completedThroughNine = completed.slice(0, -1);
    expect(() =>
      enterGameCleared(clearedFinal, {
        version: 1,
        highestUnlocked: 10,
        completed: completedThroughNine,
        bestMovesByStage: Object.fromEntries(
          LEVELS.slice(0, -1).map((level) => [level.id, level.optimalMoves]),
        ),
      }),
    ).toThrowError(expect.objectContaining({ code: "INCOMPLETE_PROGRESS" }));
    const ninthSolution = solveLevel(LEVELS[8]);
    const clearedNinth = clearStage(8, ninthSolution?.directions ?? []);
    expect(() => enterGameCleared(clearedNinth, progress)).toThrowError(
      expect.objectContaining({ code: "INVALID_PHASE_STATE" }),
    );
  });

  it("updates Stage 10 progress before the explicit game-clear transition", () => {
    let progress: ProgressV1 = {
      version: 1,
      highestUnlocked: 1,
      completed: [],
      bestMovesByStage: {},
    };
    let finalState: GameState | undefined;

    LEVELS.forEach((level, stageIndex) => {
      const solution = solveLevel(level);
      expect(solution).not.toBeNull();
      const cleared = clearStage(stageIndex, solution?.directions ?? []);
      expect(cleared.phase).toBe("stageCleared");
      progress = completeStage(LEVELS, progress, cleared);
      finalState = cleared;
    });

    expect(progress.completed).toEqual(LEVELS.map((level) => level.id));
    expect(progress.highestUnlocked).toBe(10);
    expect(finalState?.phase).toBe("stageCleared");
    expect(enterGameCleared(finalState as GameState, progress).phase).toBe("gameCleared");
  });
});
