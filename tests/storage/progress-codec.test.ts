import { describe, expect, it } from "vitest";
import type { ProgressV1 } from "../../lib/game/types";
import {
  createInitialProgress,
  decodeProgress,
  encodeProgress,
  INITIAL_PROGRESS,
  PROGRESS_STORAGE_KEY,
} from "../../lib/storage/progress-codec";
import { TEST_LEVELS } from "./fixtures";

const VALID_PROGRESS: ProgressV1 = {
  version: 1,
  highestUnlocked: 4,
  completed: ["stage-01", "stage-02", "stage-03"],
  bestMovesByStage: {
    "stage-01": 4,
    "stage-02": 7,
    "stage-03": 9,
  },
};

describe("progress codec", () => {
  it("defines the v1 key and returns independent initial progress objects", () => {
    expect(PROGRESS_STORAGE_KEY).toBe("chase-game:progress:v1");
    expect(INITIAL_PROGRESS).toEqual({
      version: 1,
      highestUnlocked: 1,
      completed: [],
      bestMovesByStage: {},
    });

    const first = createInitialProgress();
    const second = createInitialProgress();
    first.completed.push("stage-01");

    expect(second).toEqual(INITIAL_PROGRESS);
  });

  it("treats a missing value as a first-use default, not an invalid recovery", () => {
    expect(decodeProgress(null, TEST_LEVELS)).toEqual({
      progress: createInitialProgress(),
      recoveredFromInvalid: false,
    });
  });

  it("decodes valid data and normalizes completed stages to level order", () => {
    const raw = JSON.stringify({
      ...VALID_PROGRESS,
      completed: ["stage-03", "stage-01", "stage-02"],
      bestMovesByStage: {
        "stage-03": 9,
        "stage-01": 4,
        "stage-02": 7,
      },
    });

    expect(decodeProgress(raw, TEST_LEVELS)).toEqual({
      progress: VALID_PROGRESS,
      recoveredFromInvalid: false,
    });
  });

  it("encodes deterministically without changing its input", () => {
    const progress: ProgressV1 = {
      ...VALID_PROGRESS,
      completed: ["stage-03", "stage-01", "stage-02"],
      bestMovesByStage: {
        "stage-03": 9,
        "stage-01": 4,
        "stage-02": 7,
      },
    };
    const before = structuredClone(progress);

    expect(encodeProgress(progress)).toBe(
      '{"version":1,"highestUnlocked":4,"completed":["stage-01","stage-02","stage-03"],"bestMovesByStage":{"stage-01":4,"stage-02":7,"stage-03":9}}',
    );
    expect(progress).toEqual(before);
  });

  it.each([
    ["malformed JSON", "{"],
    ["null JSON", "null"],
    ["wrong version", JSON.stringify({ ...VALID_PROGRESS, version: 2 })],
    [
      "missing field",
      JSON.stringify({
        version: 1,
        highestUnlocked: 4,
        completed: VALID_PROGRESS.completed,
      }),
    ],
    [
      "out-of-range highest stage",
      JSON.stringify({ ...VALID_PROGRESS, highestUnlocked: 11 }),
    ],
    [
      "fractional highest stage",
      JSON.stringify({ ...VALID_PROGRESS, highestUnlocked: 3.5 }),
    ],
    [
      "unknown stage",
      JSON.stringify({
        ...VALID_PROGRESS,
        completed: ["stage-01", "stage-02", "stage-xx"],
      }),
    ],
    [
      "duplicate completed stage",
      JSON.stringify({
        ...VALID_PROGRESS,
        completed: ["stage-01", "stage-02", "stage-02"],
      }),
    ],
    [
      "non-contiguous completion",
      JSON.stringify({
        version: 1,
        highestUnlocked: 3,
        completed: ["stage-01", "stage-03"],
        bestMovesByStage: { "stage-01": 3, "stage-03": 7 },
      }),
    ],
    [
      "highest stage inconsistent with completed",
      JSON.stringify({ ...VALID_PROGRESS, highestUnlocked: 3 }),
    ],
    [
      "missing best moves",
      JSON.stringify({
        ...VALID_PROGRESS,
        bestMovesByStage: { "stage-01": 4, "stage-02": 7 },
      }),
    ],
    [
      "best moves for an incomplete stage",
      JSON.stringify({
        ...VALID_PROGRESS,
        bestMovesByStage: {
          ...VALID_PROGRESS.bestMovesByStage,
          "stage-04": 10,
        },
      }),
    ],
    [
      "non-integer best moves",
      JSON.stringify({
        ...VALID_PROGRESS,
        bestMovesByStage: {
          ...VALID_PROGRESS.bestMovesByStage,
          "stage-03": 9.5,
        },
      }),
    ],
    [
      "best moves below one",
      JSON.stringify({
        ...VALID_PROGRESS,
        bestMovesByStage: {
          ...VALID_PROGRESS.bestMovesByStage,
          "stage-01": 0,
        },
      }),
    ],
    [
      "best moves below the level optimum",
      JSON.stringify({
        ...VALID_PROGRESS,
        bestMovesByStage: {
          ...VALID_PROGRESS.bestMovesByStage,
          "stage-03": 6,
        },
      }),
    ],
  ])("rejects %s without throwing or partially trusting it", (_label, raw) => {
    expect(decodeProgress(raw, TEST_LEVELS)).toEqual({
      progress: createInitialProgress(),
      recoveredFromInvalid: true,
    });
  });

  it("accepts all ten completed stages with highestUnlocked capped at ten", () => {
    const completed = TEST_LEVELS.map((level) => level.id);
    const bestMovesByStage = Object.fromEntries(
      TEST_LEVELS.map((level) => [level.id, level.optimalMoves]),
    );
    const raw = JSON.stringify({
      version: 1,
      highestUnlocked: 10,
      completed,
      bestMovesByStage,
    });

    expect(decodeProgress(raw, TEST_LEVELS).recoveredFromInvalid).toBe(false);
  });
});
