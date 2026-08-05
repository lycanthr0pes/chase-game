import { describe, expect, it } from "vitest";

import {
  LEVELS,
  analyzeLevelTopology,
  createInitialState,
  resolveTurn,
  solveLevel,
  validateLevel,
  validateLevelSet,
  type LevelDefinition,
} from "@/lib/game";
import {
  CANONICAL_LEVEL_FIXTURES,
  directionsFromQa,
} from "../fixtures/canonical-levels";

describe("canonical level content", () => {
  it("matches the specification byte-for-byte", () => {
    expect(LEVELS).toEqual(
      CANONICAL_LEVEL_FIXTURES.map(({ id, map, optimalMoves }) => ({ id, map, optimalMoves })),
    );
  });

  it("passes set, structure, symbol, actor, connectivity and solver validation", () => {
    expect(validateLevelSet(LEVELS)).toEqual({ valid: true, issues: [] });
  });

  it.each(CANONICAL_LEVEL_FIXTURES)(
    "$id is solvable in exactly $optimalMoves moves",
    ({ id, optimalMoves }) => {
      const level = LEVELS.find((candidate) => candidate.id === id);
      expect(level).toBeDefined();
      expect(solveLevel(level as LevelDefinition)?.moves).toBe(optimalMoves);
    },
  );

  it.each(CANONICAL_LEVEL_FIXTURES)("$id is cleared by its canonical QA input", ({ id, qaInput, optimalMoves }) => {
    const stageIndex = LEVELS.findIndex((candidate) => candidate.id === id);
    let state = createInitialState(LEVELS, stageIndex);

    for (const direction of directionsFromQa(qaInput)) {
      const result = resolveTurn(LEVELS, state, direction);
      expect(result.consumedTurn).toBe(true);
      state = result.state;
    }

    expect(state.phase).toBe("stageCleared");
    expect(state.turnCount).toBe(optimalMoves);
  });

  it.each(CANONICAL_LEVEL_FIXTURES)(
    "$id is entirely loop-based with multiple decision points",
    ({ id, cycleRank }) => {
      const level = LEVELS.find((candidate) => candidate.id === id);
      expect(level).toBeDefined();
      const topology = analyzeLevelTopology(level as LevelDefinition);

      expect(topology.cycleRank).toBe(cycleRank);
      expect(topology.loopCoreTiles).toBe(topology.walkableTiles);
      expect(topology.deadEnds).toBe(0);
      expect(topology.junctions).toBeGreaterThanOrEqual(2);
      expect(topology.playerInLoopCore).toBe(true);
      expect(topology.enemyInLoopCore).toBe(true);
    },
  );

  it("raises difficulty strictly from stage to stage", () => {
    expect(LEVELS.map(({ optimalMoves }) => optimalMoves)).toEqual([
      8, 11, 14, 17, 20, 23, 26, 29, 32, 36,
    ]);
  });
});

describe("level validation diagnostics", () => {
  const invalid = (overrides: Partial<LevelDefinition>): LevelDefinition => ({
    id: "stage-01",
    map: ["#####", "#P.E#", "#...#", "#####"],
    optimalMoves: 2,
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
    { overrides: { map: ["P.E"] }, code: "NO_WALKABLE_LOOP" },
    {
      overrides: {
        map: ["#####", "#...#", "#.E.#", "#...#", "###P#", "#####"],
      },
      code: "ACTOR_OUTSIDE_LOOP",
    },
    { overrides: { map: ["PE", ".."], optimalMoves: 1 }, code: "INSUFFICIENT_DECISION_POINTS" },
    { overrides: { map: ["P.E", "##.", "..."] }, code: "WALKABLE_DEAD_END" },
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

  it("reports a non-increasing optimal-move difficulty curve", () => {
    const malformed = LEVELS.map((level, index) =>
      index === 1 ? { ...level, optimalMoves: LEVELS[0]!.optimalMoves } : level,
    );

    expect(validateLevelSet(malformed).issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "NON_INCREASING_DIFFICULTY",
          levelId: "stage-02",
        }),
      ]),
    );
  });
});
