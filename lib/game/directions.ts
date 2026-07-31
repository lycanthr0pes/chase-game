import type { Direction, Position } from "./types";

export const DIRECTIONS = ["up", "right", "down", "left"] as const satisfies readonly Direction[];

export const DIRECTION_DELTAS: Readonly<Record<Direction, Position>> = {
  up: { row: -1, col: 0 },
  right: { row: 0, col: 1 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
};

export function movePosition(position: Position, direction: Direction): Position {
  const delta = DIRECTION_DELTAS[direction];

  return {
    row: position.row + delta.row,
    col: position.col + delta.col,
  };
}

export function positionsEqual(left: Position, right: Position): boolean {
  return left.row === right.row && left.col === right.col;
}

export function positionKey(position: Position): string {
  return `${position.row},${position.col}`;
}

