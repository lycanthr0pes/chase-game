import type { Direction, LevelDefinition } from "../../lib/game";

export interface CanonicalLevelFixture extends LevelDefinition {
  readonly qaInput: string;
  readonly cycleRank: number;
}

export const CANONICAL_LEVEL_FIXTURES = [
  {
    id: "stage-01",
    optimalMoves: 8,
    qaInput: "RRDDUULU",
    cycleRank: 6,
    map: ["#######", "#.....#", "#P..O.#", "#...O.#", "#.O.O.#", "#E....#", "#######"],
  },
  {
    id: "stage-02",
    optimalMoves: 11,
    qaInput: "RRDULLLRURR",
    cycleRank: 6,
    map: ["#######", "#.....#", "#.O...#", "#..P..#", "#EOOO.#", "#.....#", "#######"],
  },
  {
    id: "stage-03",
    optimalMoves: 14,
    qaInput: "LLLUURLDDRRRDR",
    cycleRank: 6,
    map: ["#######", "#..E..#", "#.OOO.#", "#...P.#", "#.O...#", "#.....#", "#######"],
  },
  {
    id: "stage-04",
    optimalMoves: 17,
    qaInput: "ULLLUULLRRDDRRRDR",
    cycleRank: 8,
    map: ["#########", "#.......#", "#.O.O.O.#", "#.......#", "#EO.OOO.#", "#.O.....#", "#.O.OOP.#", "#.......#", "#########"],
  },
  {
    id: "stage-05",
    optimalMoves: 20,
    qaInput: "DRRRRUUUDDDLLLLUUULU",
    cycleRank: 9,
    map: ["#########", "#..E....#", "#...O.O.#", "#.....O.#", "#.OPOOO.#", "#.......#", "#.O.O.O.#", "#...O...#", "#########"],
  },
  {
    id: "stage-06",
    optimalMoves: 23,
    qaInput: "RRUULRRRUURRDUDDLLDDRDR",
    cycleRank: 8,
    map: ["#########", "#.E.....#", "#.OOO.O.#", "#.......#", "#OO.O.OO#", "#P......#", "#.O.O...#", "#...O...#", "#########"],
  },
  {
    id: "stage-07",
    optimalMoves: 26,
    qaInput: "URRDULLDDLLDDDUUUUULLRRRDR",
    cycleRank: 9,
    map: ["#########", "#.......#", "#.O..PO.#", "#.....O.#", "#.O.OOO.#", "#...OE..#", "#.O.O.O.#", "#.......#", "#########"],
  },
  {
    id: "stage-08",
    optimalMoves: 29,
    qaInput: "UULLUURRUDUUDULLDDDDLLDUUULUU",
    cycleRank: 8,
    map: ["#########", "#.......#", "#..OO.O.#", "#.......#", "#.O.OEOO#", "#.......#", "#.O.OOO.#", "#......P#", "#########"],
  },
  {
    id: "stage-09",
    optimalMoves: 32,
    qaInput: "RDDDDRRDUDULLUURRUDUULLDDDDLLDLU",
    cycleRank: 9,
    map: ["#########", "#...P...#", "#.O.O.O.#", "#.......#", "#OO.O.OO#", "#.......#", "#...O.O.#", "#...OE..#", "#########"],
  },
  {
    id: "stage-10",
    optimalMoves: 36,
    qaInput: "LLLUURRUURRDUDDLLLLUULRDDDDLLRRRRRDR",
    cycleRank: 9,
    map: ["#########", "#...O...#", "#.O.O.O.#", "#......E#", "#.O.OOOO#", "#.....P.#", "#.O.O...#", "#.......#", "#########"],
  },
] as const satisfies readonly CanonicalLevelFixture[];

export const CANONICAL_QA_INPUTS = CANONICAL_LEVEL_FIXTURES.map(
  ({ qaInput }) => qaInput,
);

const DIRECTION_BY_LETTER = {
  U: "up",
  R: "right",
  D: "down",
  L: "left",
} as const satisfies Readonly<Record<string, Direction>>;

export function directionsFromQa(value: string): readonly Direction[] {
  return Array.from(value, (letter) => {
    const direction = DIRECTION_BY_LETTER[letter as keyof typeof DIRECTION_BY_LETTER];
    if (direction === undefined) {
      throw new TypeError(`Unknown QA direction ${letter}.`);
    }
    return direction;
  });
}
