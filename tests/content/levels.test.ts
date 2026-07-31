import { describe, expect, it } from "vitest";

import {
  LEVELS,
  createInitialState,
  resolveTurn,
  solveLevel,
  validateLevel,
  validateLevelSet,
  type Direction,
  type LevelDefinition,
} from "@/lib/game";

const EXPECTED_CONTENT = [
  {
    id: "stage-01",
    optimalMoves: 3,
    qa: "RRU",
    map: ["#####", "#.#.#", "#.#E#", "#P..#", "#####"],
  },
  {
    id: "stage-02",
    optimalMoves: 6,
    qa: "RRDDLL",
    map: ["#####", "#P.E#", "###.#", "#...#", "#####"],
  },
  {
    id: "stage-03",
    optimalMoves: 7,
    qa: "DDLLDDR",
    map: ["#######", "#....P#", "#OOOO.#", "#.O.E.#", "#.O.OO#", "#.....#", "#######"],
  },
  {
    id: "stage-04",
    optimalMoves: 10,
    qa: "RDDLLDDLLU",
    map: ["#######", "#...P.#", "#OOOO.#", "#.O...#", "#.O.OO#", "#E....#", "#######"],
  },
  {
    id: "stage-05",
    optimalMoves: 13,
    qa: "RDDRRDDLLLLUU",
    map: ["#######", "#.P.O.#", "#OO.O.#", "#.O...#", "#EOOO.#", "#.....#", "#######"],
  },
  {
    id: "stage-06",
    optimalMoves: 16,
    qa: "DDDDRRRRUULLUURR",
    map: ["#######", "#POE..#", "#.O.OO#", "#.O...#", "#.OOO.#", "#.....#", "#######"],
  },
  {
    id: "stage-07",
    optimalMoves: 19,
    qa: "DLLLLDDRRDDRRUURRDD",
    map: ["#########", "#.....O.#", "#OOOOPO.#", "#.....O.#", "#.OOOOO.#", "#...O...#", "#OO.O.OE#", "#.....O.#", "#########"],
  },
  {
    id: "stage-08",
    optimalMoves: 23,
    qa: "RRUURRDDRRDDDDLLLLUULLD",
    map: ["#########", "#.O...O.#", "#.O.O.O.#", "#P..O...#", "#OOOOOO.#", "#.....O.#", "#EO.OOO.#", "#.O.....#", "#########"],
  },
  {
    id: "stage-09",
    optimalMoves: 27,
    qa: "DDDDDRRUURRDDRRUUUULLUULLDD",
    map: ["#########", "#.O.E...#", "#PO.O.OO#", "#.O.O...#", "#.OOOOO.#", "#.O...O.#", "#.O.O.O.#", "#...O...#", "#########"],
  },
  {
    id: "stage-10",
    optimalMoves: 30,
    qa: "RRDDLLDDDDRRUURRDDRRUUUULLUURR",
    map: ["#########", "#P..O...#", "#OO.O.OO#", "#E..O...#", "#.OOOOO.#", "#.O...O.#", "#.O.O.O.#", "#...O...#", "#########"],
  },
] as const;

const DIRECTION_BY_LETTER = {
  U: "up",
  R: "right",
  D: "down",
  L: "left",
} as const satisfies Readonly<Record<string, Direction>>;

function directions(value: string): readonly Direction[] {
  return Array.from(value, (letter) => {
    const direction = DIRECTION_BY_LETTER[letter as keyof typeof DIRECTION_BY_LETTER];
    if (direction === undefined) {
      throw new TypeError(`Unknown QA direction ${letter}.`);
    }
    return direction;
  });
}

describe("canonical level content", () => {
  it("matches the specification byte-for-byte", () => {
    expect(LEVELS).toEqual(
      EXPECTED_CONTENT.map(({ id, map, optimalMoves }) => ({ id, map, optimalMoves })),
    );
  });

  it("passes set, structure, symbol, actor, connectivity and solver validation", () => {
    expect(validateLevelSet(LEVELS)).toEqual({ valid: true, issues: [] });
  });

  it.each(EXPECTED_CONTENT)(
    "$id is solvable in exactly $optimalMoves moves",
    ({ id, optimalMoves }) => {
      const level = LEVELS.find((candidate) => candidate.id === id);
      expect(level).toBeDefined();
      expect(solveLevel(level as LevelDefinition)?.moves).toBe(optimalMoves);
    },
  );

  it.each(EXPECTED_CONTENT)("$id is cleared by its canonical QA input", ({ id, qa, optimalMoves }) => {
    const stageIndex = LEVELS.findIndex((candidate) => candidate.id === id);
    let state = createInitialState(LEVELS, stageIndex);

    for (const direction of directions(qa)) {
      const result = resolveTurn(LEVELS, state, direction);
      expect(result.consumedTurn).toBe(true);
      state = result.state;
    }

    expect(state.phase).toBe("stageCleared");
    expect(state.turnCount).toBe(optimalMoves);
  });
});

describe("level validation diagnostics", () => {
  const invalid = (overrides: Partial<LevelDefinition>): LevelDefinition => ({
    id: "stage-01",
    map: ["PE"],
    optimalMoves: 1,
    ...overrides,
  });

  it.each([
    { overrides: { map: [] }, code: "EMPTY_MAP" },
    { overrides: { map: ["PE", "."] }, code: "NON_RECTANGULAR" },
    { overrides: { map: ["P.......E."] }, code: "MAP_TOO_LARGE" },
    { overrides: { map: ["PXE"] }, code: "UNKNOWN_TILE" },
    { overrides: { map: ["P.EP"] }, code: "PLAYER_COUNT" },
    { overrides: { map: ["P..."] }, code: "ENEMY_COUNT" },
    { overrides: { map: ["P#E"] }, code: "DISCONNECTED_WALKABLE" },
    { overrides: { optimalMoves: 0 }, code: "INVALID_OPTIMAL_MOVES" },
    { overrides: { map: ["P.", ".E"] }, code: "UNSOLVABLE" },
    { overrides: { map: ["P.E"], optimalMoves: 1 }, code: "OPTIMAL_MISMATCH" },
  ] as const)("reports $code", ({ overrides, code }) => {
    expect(validateLevel(invalid(overrides)).issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code })]),
    );
  });

  it("reports level count, duplicate ids, missing ids and ordering independently", () => {
    const malformed = [LEVELS[1], LEVELS[1], ...LEVELS.slice(2, -1)];
    const codes = validateLevelSet(malformed).issues.map((issue) => issue.code);

    expect(codes).toEqual(
      expect.arrayContaining([
        "LEVEL_COUNT",
        "DUPLICATE_LEVEL_ID",
        "MISSING_LEVEL_ID",
        "LEVEL_ORDER",
      ]),
    );
  });
});
