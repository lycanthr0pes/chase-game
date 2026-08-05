import { describe, expect, it } from "vitest";

import {
  GameInvariantError,
  LEVELS,
  createInitialState,
  resolveTurn,
  restartStage,
  undoTurn,
  type Direction,
  type GameState,
  type LevelDefinition,
} from "@/lib/game";

function registry(map: readonly string[]): readonly LevelDefinition[] {
  return [{ id: "stage-01", map, optimalMoves: 1 }];
}

describe("game engine", () => {
  it("creates the exact initial state from P and E", () => {
    expect(createInitialState(LEVELS, 0)).toEqual({
      stageIndex: 0,
      player: { row: 2, col: 1 },
      enemy: { row: 5, col: 1 },
      turnCount: 0,
      phase: "playing",
      history: [],
    });
  });

  it.each<Direction>(["up", "right", "down", "left"])(
    "accepts a walkable %s move",
    (direction) => {
      const levels = registry([
        "#######",
        "#.....#",
        "#..P..#",
        "#.....#",
        "#....E#",
        "#######",
      ]);
      const result = resolveTurn(levels, createInitialState(levels, 0), direction);

      expect(result.consumedTurn).toBe(true);
      expect(result.state.turnCount).toBe(1);
      expect(result.state.history).toHaveLength(1);
      expect(result.events[0]?.type).toBe("playerMoved");
    },
  );

  it.each([
    {
      name: "outside the board",
      map: ["P.E"],
      direction: "up" as const,
    },
    {
      name: "a wall",
      map: ["#####", "#P#E#", "#...#", "#####"],
      direction: "right" as const,
    },
    {
      name: "an obstacle",
      map: ["#####", "#POE#", "#...#", "#####"],
      direction: "right" as const,
    },
  ])("does not consume a turn when moving into $name", ({ map, direction }) => {
    const levels = registry(map);
    const state = createInitialState(levels, 0);
    const before = structuredClone(state);
    const result = resolveTurn(levels, state, direction);

    expect(result).toEqual({
      state: before,
      consumedTurn: false,
      events: [{ type: "invalidMove", direction }],
    });
    expect(result.state).toBe(state);
  });

  it("captures immediately after the player move without moving the enemy", () => {
    const levels = registry(["#####", "#PE.#", "#####"]);
    const result = resolveTurn(levels, createInitialState(levels, 0), "right");

    expect(result.consumedTurn).toBe(true);
    expect(result.state).toMatchObject({
      player: { row: 1, col: 2 },
      enemy: { row: 1, col: 2 },
      turnCount: 1,
      phase: "stageCleared",
    });
    expect(result.events).toEqual([
      {
        type: "playerMoved",
        from: { row: 1, col: 1 },
        to: { row: 1, col: 2 },
      },
      { type: "captured", at: { row: 1, col: 2 } },
    ]);
  });

  it("emits exactly playerMoved then enemyMoved for a normal turn", () => {
    const levels = registry([
      "#####",
      "#P..#",
      "#...#",
      "#..E#",
      "#####",
    ]);
    const result = resolveTurn(levels, createInitialState(levels, 0), "right");

    expect(result.events).toEqual([
      {
        type: "playerMoved",
        from: { row: 1, col: 1 },
        to: { row: 1, col: 2 },
      },
      {
        type: "enemyMoved",
        from: { row: 3, col: 3 },
        to: { row: 2, col: 3 },
      },
    ]);
  });

  it("emits enemyStayed when the player's new position blocks the only exit", () => {
    const levels = registry([
      "#####",
      "#P..#",
      "#OEO#",
      "#OOO#",
      "#####",
    ]);
    const result = resolveTurn(levels, createInitialState(levels, 0), "right");

    expect(result.events).toEqual([
      {
        type: "playerMoved",
        from: { row: 1, col: 1 },
        to: { row: 1, col: 2 },
      },
      { type: "enemyStayed", at: { row: 2, col: 2 } },
    ]);
  });

  it("allows the enemy to enter the player's previous position", () => {
    const levels = registry(["#####", "##.##", "#EP##", "#####"]);
    const result = resolveTurn(levels, createInitialState(levels, 0), "up");

    expect(result.events[1]).toEqual({
      type: "enemyMoved",
      from: { row: 2, col: 1 },
      to: { row: 2, col: 2 },
    });
  });

  it("does not resolve turns outside the playing phase", () => {
    const levels = registry(["#####", "#PE.#", "#####"]);
    const cleared = resolveTurn(levels, createInitialState(levels, 0), "right").state;
    const result = resolveTurn(levels, cleared, "left");

    expect(result).toEqual({ state: cleared, consumedTurn: false, events: [] });
    expect(result.state).toBe(cleared);
  });

  it("restores an entire valid turn with Undo and discards that future", () => {
    const levels = registry([
      "#####",
      "#P..#",
      "#...#",
      "#..E#",
      "#####",
    ]);
    const initial = createInitialState(levels, 0);
    const first = resolveTurn(levels, initial, "right").state;
    const second = resolveTurn(levels, first, "down").state;

    expect(undoTurn(second)).toEqual(first);
    expect(undoTurn(first)).toEqual(initial);
    expect(resolveTurn(levels, undoTurn(second), "left").state.history).toHaveLength(2);
  });

  it("does not undo cleared states or an empty history", () => {
    const levels = registry(["#####", "#PE.#", "#####"]);
    const initial = createInitialState(levels, 0);
    const cleared = resolveTurn(levels, initial, "right").state;

    expect(undoTurn(initial)).toBe(initial);
    expect(undoTurn(cleared)).toBe(cleared);
    const gameCleared: GameState = { ...cleared, phase: "gameCleared" };
    expect(undoTurn(gameCleared)).toBe(gameCleared);
  });

  it("restarts the current stage without retaining turn history", () => {
    const state = resolveTurn(LEVELS, createInitialState(LEVELS, 1), "right").state;

    expect(restartStage(LEVELS, state)).toEqual(createInitialState(LEVELS, 1));
  });

  it("never mutates caller-owned state", () => {
    const state = createInitialState(LEVELS, 0);
    const before = structuredClone(state);
    resolveTurn(LEVELS, state, "right");

    expect(state).toEqual(before);
  });

  it("rejects programmer errors with stable invariant codes", () => {
    try {
      createInitialState(LEVELS, -1);
      throw new Error("Expected createInitialState to reject an invalid stage index.");
    } catch (error) {
      expect(error).toBeInstanceOf(GameInvariantError);
      expect((error as GameInvariantError).code).toBe("INVALID_STAGE_INDEX");
    }

    const invalidPosition: GameState = {
      ...createInitialState(LEVELS, 0),
      player: { row: 0, col: 0 },
    };
    expect(() => resolveTurn(LEVELS, invalidPosition, "right")).toThrowError(
      expect.objectContaining({ code: "INVALID_ACTOR_POSITION" }),
    );

    const invalidPhase: GameState = {
      ...createInitialState(LEVELS, 0),
      phase: "stageCleared",
    };
    expect(() => restartStage(LEVELS, invalidPhase)).toThrowError(
      expect.objectContaining({ code: "INVALID_PHASE_STATE" }),
    );

    const inconsistentHistory: GameState = {
      ...createInitialState(LEVELS, 0),
      turnCount: 1,
    };
    expect(() => resolveTurn(LEVELS, inconsistentHistory, "right")).toThrowError(
      expect.objectContaining({ code: "INVALID_PHASE_STATE" }),
    );
  });
});
