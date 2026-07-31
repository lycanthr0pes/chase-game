import { DIRECTIONS, movePosition, positionsEqual } from "./directions";
import { chooseEnemyMoveOnBoard } from "./enemy-ai";
import { compositePositionKey, isWalkablePosition, parseLevel } from "./map";
import type { Direction, LevelDefinition, Position, SolveResult } from "./types";

interface SearchNode {
  player: Position;
  enemy: Position;
  directions: readonly Direction[];
}

export function solveLevel(level: LevelDefinition): SolveResult | null {
  let board;
  try {
    board = parseLevel(level);
  } catch {
    return null;
  }

  const initial: SearchNode = {
    player: board.playerStart,
    enemy: board.enemyStart,
    directions: [],
  };
  const visited = new Set([compositePositionKey(initial.player, initial.enemy)]);
  const queue: SearchNode[] = [initial];
  let queueIndex = 0;

  while (queueIndex < queue.length) {
    const current = queue[queueIndex];
    queueIndex += 1;
    if (current === undefined) {
      break;
    }

    for (const direction of DIRECTIONS) {
      const player = movePosition(current.player, direction);
      if (!isWalkablePosition(board, player)) {
        continue;
      }

      const directions = [...current.directions, direction];
      if (positionsEqual(player, current.enemy)) {
        return { moves: directions.length, directions };
      }

      const enemy = chooseEnemyMoveOnBoard(board, player, current.enemy);
      const key = compositePositionKey(player, enemy);
      if (visited.has(key)) {
        continue;
      }

      visited.add(key);
      queue.push({ player, enemy, directions });
    }
  }

  return null;
}

