import { positionKey, positionsEqual } from "./directions";
import type { LevelDefinition, Position, Tile } from "./types";

const TILE_SET: ReadonlySet<string> = new Set(["#", "O", ".", "P", "E"]);

export interface ParsedLevel {
  readonly rows: number;
  readonly cols: number;
  readonly tiles: readonly (readonly Tile[])[];
  readonly playerStart: Position;
  readonly enemyStart: Position;
}

export function isTile(value: string): value is Tile {
  return TILE_SET.has(value);
}

export function isWalkableTile(tile: Tile): boolean {
  return tile !== "#" && tile !== "O";
}

export function isInside(board: ParsedLevel, position: Position): boolean {
  return (
    Number.isInteger(position.row) &&
    Number.isInteger(position.col) &&
    position.row >= 0 &&
    position.row < board.rows &&
    position.col >= 0 &&
    position.col < board.cols
  );
}

export function tileAt(board: ParsedLevel, position: Position): Tile | undefined {
  if (!isInside(board, position)) {
    return undefined;
  }

  return board.tiles[position.row]?.[position.col];
}

export function isWalkablePosition(board: ParsedLevel, position: Position): boolean {
  const tile = tileAt(board, position);
  return tile !== undefined && isWalkableTile(tile);
}

export function parseLevel(level: LevelDefinition): ParsedLevel {
  if (level.map.length === 0 || level.map[0]?.length === 0) {
    throw new TypeError(`Level ${level.id} has an empty map.`);
  }

  const cols = level.map[0].length;
  const tiles: Tile[][] = [];
  const players: Position[] = [];
  const enemies: Position[] = [];

  level.map.forEach((line, row) => {
    if (line.length !== cols) {
      throw new TypeError(`Level ${level.id} is not rectangular.`);
    }

    const tileRow: Tile[] = [];
    Array.from(line).forEach((value, col) => {
      if (!isTile(value)) {
        throw new TypeError(`Level ${level.id} contains an unknown tile at ${row},${col}.`);
      }

      tileRow.push(value);
      if (value === "P") {
        players.push({ row, col });
      } else if (value === "E") {
        enemies.push({ row, col });
      }
    });
    tiles.push(tileRow);
  });

  if (players.length !== 1 || enemies.length !== 1) {
    throw new TypeError(`Level ${level.id} must contain exactly one P and one E.`);
  }

  const playerStart = players[0];
  const enemyStart = enemies[0];
  if (playerStart === undefined || enemyStart === undefined || positionsEqual(playerStart, enemyStart)) {
    throw new TypeError(`Level ${level.id} has invalid actor positions.`);
  }

  return {
    rows: level.map.length,
    cols,
    tiles,
    playerStart,
    enemyStart,
  };
}

export function walkablePositions(board: ParsedLevel): readonly Position[] {
  const positions: Position[] = [];

  board.tiles.forEach((row, rowIndex) => {
    row.forEach((tile, colIndex) => {
      if (isWalkableTile(tile)) {
        positions.push({ row: rowIndex, col: colIndex });
      }
    });
  });

  return positions;
}

export function compositePositionKey(player: Position, enemy: Position): string {
  return `${positionKey(player)}|${positionKey(enemy)}`;
}

