import { performance } from "node:perf_hooks";

import { describe, expect, it } from "vitest";

import {
  createInitialState,
  resolveTurn,
  type LevelDefinition,
} from "@/lib/game";

const MAXIMUM_BOARD_LEVEL = {
  id: "stage-01",
  map: [
    "#########",
    "#P......#",
    "#.......#",
    "#.......#",
    "#.......#",
    "#.......#",
    "#.......#",
    "#......E#",
    "#########",
  ],
  optimalMoves: 36,
} as const satisfies LevelDefinition;

const LEVELS = [MAXIMUM_BOARD_LEVEL] as const;
const WARMUP_ITERATIONS = 500;
const SAMPLE_COUNT = 2_000;
const TURN_BUDGET_MS = 16;
const NORMAL_HISTORY_LENGTH = 36;

function percentile(samples: readonly number[], percentileValue: number): number {
  if (samples.length === 0) {
    throw new RangeError("Performance samples must not be empty.");
  }
  if (percentileValue <= 0 || percentileValue > 1) {
    throw new RangeError("Percentile must be greater than 0 and at most 1.");
  }

  const ordered = [...samples].sort((left, right) => left - right);
  const index = Math.max(0, Math.ceil(ordered.length * percentileValue) - 1);
  const value = ordered[index];
  if (value === undefined) {
    throw new RangeError("The requested percentile has no sample.");
  }
  return value;
}

describe("QA-10 resolveTurn performance", () => {
  it("keeps the p95 normal-turn resolution below 16ms on a maximum 9x9 board", () => {
    expect(MAXIMUM_BOARD_LEVEL.map).toHaveLength(9);
    expect(MAXIMUM_BOARD_LEVEL.map.every((row) => row.length === 9)).toBe(true);

    const start = createInitialState(LEVELS, 0);
    const initial = {
      ...start,
      turnCount: NORMAL_HISTORY_LENGTH,
      history: Array.from({ length: NORMAL_HISTORY_LENGTH }, (_, index) => ({
        player: { ...start.player },
        enemy: { ...start.enemy },
        turnCount: index,
        phase: "playing" as const,
      })),
    };
    const expectedEventTypes = ["playerMoved", "enemyMoved"];

    for (let iteration = 0; iteration < WARMUP_ITERATIONS; iteration += 1) {
      const result = resolveTurn(LEVELS, initial, "right");
      expect(result.consumedTurn).toBe(true);
    }

    const samples: number[] = [];
    let eventChecksum = 0;
    for (let iteration = 0; iteration < SAMPLE_COUNT; iteration += 1) {
      const startedAt = performance.now();
      const result = resolveTurn(LEVELS, initial, "right");
      samples.push(performance.now() - startedAt);
      eventChecksum += result.events.length;

      if (iteration === 0) {
        expect(result.state.phase).toBe("playing");
        expect(result.events.map(({ type }) => type)).toEqual(expectedEventTypes);
      }
    }

    expect(eventChecksum).toBe(SAMPLE_COUNT * expectedEventTypes.length);
    expect(percentile(samples, 0.95)).toBeLessThan(TURN_BUDGET_MS);
  });
});
