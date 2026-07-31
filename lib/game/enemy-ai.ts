import { DIRECTIONS, movePosition, positionKey, positionsEqual } from "./directions";
import {
  isWalkablePosition,
  parseLevel,
  type ParsedLevel,
} from "./map";
import type { LevelDefinition, Position } from "./types";

export function shortestPathLength(
  board: ParsedLevel,
  start: Position,
  target: Position,
): number | null {
  if (!isWalkablePosition(board, start) || !isWalkablePosition(board, target)) {
    return null;
  }

  if (positionsEqual(start, target)) {
    return 0;
  }

  const visited = new Set([positionKey(start)]);
  const queue: Array<{ position: Position; distance: number }> = [
    { position: start, distance: 0 },
  ];
  let queueIndex = 0;

  while (queueIndex < queue.length) {
    const current = queue[queueIndex];
    queueIndex += 1;
    if (current === undefined) {
      break;
    }

    for (const direction of DIRECTIONS) {
      const next = movePosition(current.position, direction);
      const key = positionKey(next);
      if (visited.has(key) || !isWalkablePosition(board, next)) {
        continue;
      }

      if (positionsEqual(next, target)) {
        return current.distance + 1;
      }

      visited.add(key);
      queue.push({ position: next, distance: current.distance + 1 });
    }
  }

  return null;
}

export function chooseEnemyMoveOnBoard(
  board: ParsedLevel,
  playerAfterMove: Position,
  enemy: Position,
): Position {
  const candidates = DIRECTIONS.map((direction) => movePosition(enemy, direction)).filter(
    (candidate) =>
      isWalkablePosition(board, candidate) && !positionsEqual(candidate, playerAfterMove),
  );

  if (candidates.length === 0) {
    return { ...enemy };
  }

  let selected: Position | undefined;
  let selectedDistance = -1;

  for (const candidate of candidates) {
    const distance = shortestPathLength(board, candidate, playerAfterMove);
    if (distance === null) {
      throw new TypeError("The level contains a walkable position disconnected from the player.");
    }

    if (distance > selectedDistance) {
      selected = candidate;
      selectedDistance = distance;
    }
  }

  if (selected === undefined) {
    throw new TypeError("No enemy move could be selected from legal candidates.");
  }

  return selected;
}

export function chooseEnemyMove(
  level: LevelDefinition,
  playerAfterMove: Position,
  enemy: Position,
): Position {
  const board = parseLevel(level);
  return chooseEnemyMoveOnBoard(board, playerAfterMove, enemy);
}

