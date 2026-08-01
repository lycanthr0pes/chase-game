import type { Position } from "@/lib/game";

export interface ActorPositionSummaryOptions {
  rows: number;
  columns: number;
  cat: Position;
  mouse: Position;
}

function assertBoardDimension(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 1 || value > 9) {
    throw new RangeError(`${name} must be an integer from 1 through 9.`);
  }
}

function assertPosition(
  position: Position,
  rows: number,
  columns: number,
  name: string,
): void {
  if (
    !Number.isInteger(position.row) ||
    !Number.isInteger(position.col) ||
    position.row < 0 ||
    position.row >= rows ||
    position.col < 0 ||
    position.col >= columns
  ) {
    throw new RangeError(`${name} must be on an integer board coordinate.`);
  }
}

function coordinate(position: Position): string {
  return `${position.row + 1}行${position.col + 1}列`;
}

export function createActorPositionSummary({
  rows,
  columns,
  cat,
  mouse,
}: ActorPositionSummaryOptions): string {
  assertBoardDimension(rows, "Board rows");
  assertBoardDimension(columns, "Board columns");
  assertPosition(cat, rows, columns, "Cat position");
  assertPosition(mouse, rows, columns, "Mouse position");

  return `${rows}行${columns}列の盤面。猫は${coordinate(cat)}。ネズミは${coordinate(mouse)}。`;
}
