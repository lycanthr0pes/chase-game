import type { LevelDefinition, LevelId } from "../../lib/game/types";

const ids = [
  "stage-01",
  "stage-02",
  "stage-03",
  "stage-04",
  "stage-05",
  "stage-06",
  "stage-07",
  "stage-08",
  "stage-09",
  "stage-10",
] as const satisfies readonly LevelId[];

const optimalMoves = [3, 6, 7, 10, 13, 16, 19, 23, 27, 30] as const;

export const TEST_LEVELS: readonly LevelDefinition[] = ids.map((id, index) => ({
  id,
  map: ["PE"],
  optimalMoves: optimalMoves[index],
}));
