import { describe, expect, it } from "vitest";

import {
  chooseEnemyMove,
  parseLevel,
  shortestPathLength,
  type LevelDefinition,
} from "@/lib/game";

function level(map: readonly string[]): LevelDefinition {
  return { id: "stage-01", map, optimalMoves: 1 };
}

describe("enemy pathfinding", () => {
  it("measures shortest paths around walls and obstacles", () => {
    const board = parseLevel(
      level(["#######", "#P#...#", "#.#O#.#", "#...#E#", "#######"]),
    );

    expect(
      shortestPathLength(board, { row: 1, col: 1 }, { row: 3, col: 5 }),
    ).toBeNull();

    const connectedBoard = parseLevel(
      level(["#######", "#P#...#", "#.#O#.#", "#.....#", "#####E#"]),
    );
    expect(
      shortestPathLength(connectedBoard, { row: 1, col: 1 }, { row: 4, col: 5 }),
    ).toBe(7);
  });

  it("selects the greatest BFS distance and uses up-right-down-left for ties", () => {
    const openRoom = level([
      "#####",
      "#...#",
      "#.E.#",
      "#..P#",
      "#####",
    ]);

    expect(
      chooseEnemyMove(openRoom, { row: 3, col: 3 }, { row: 2, col: 2 }),
    ).toEqual({ row: 1, col: 2 });
  });

  it("excludes the player's new position and waits when no candidate remains", () => {
    const culDeSac = level([
      "#####",
      "#P..#",
      "#OEO#",
      "#OOO#",
      "#####",
    ]);

    expect(
      chooseEnemyMove(culDeSac, { row: 1, col: 2 }, { row: 2, col: 2 }),
    ).toEqual({ row: 2, col: 2 });
  });
});
