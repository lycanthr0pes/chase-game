import { DIRECTIONS, movePosition, positionKey } from "./directions";
import { isTile, isWalkableTile, parseLevel, walkablePositions } from "./map";
import { LEVEL_IDS } from "./levels";
import { solveLevel } from "./solver";
import { analyzeLevelTopology } from "./topology";
import type {
  LevelDefinition,
  LevelId,
  ValidationIssue,
  ValidationResult,
} from "./types";

function result(issues: readonly ValidationIssue[]): ValidationResult {
  return { valid: issues.length === 0, issues };
}

export function validateLevel(level: LevelDefinition): ValidationResult {
  const issues: ValidationIssue[] = [];
  const rows = level.map.length;
  const firstWidth = level.map[0]?.length ?? 0;
  const maxWidth = level.map.reduce((maximum, line) => Math.max(maximum, line.length), 0);
  const emptyMap = rows === 0 || maxWidth === 0;

  if (emptyMap) {
    issues.push({
      code: "EMPTY_MAP",
      levelId: level.id,
      message: "Map must contain at least one row and one column.",
    });
  }

  const rectangular = !emptyMap && level.map.every((line) => line.length === firstWidth);
  if (!emptyMap && !rectangular) {
    issues.push({
      code: "NON_RECTANGULAR",
      levelId: level.id,
      message: "Every map row must have the same width.",
    });
  }

  if (rows > 9 || maxWidth > 9) {
    issues.push({
      code: "MAP_TOO_LARGE",
      levelId: level.id,
      message: "Map dimensions must not exceed 9 by 9.",
    });
  }

  let playerCount = 0;
  let enemyCount = 0;
  level.map.forEach((line, row) => {
    Array.from(line).forEach((tile, col) => {
      if (!isTile(tile)) {
        issues.push({
          code: "UNKNOWN_TILE",
          levelId: level.id,
          position: { row, col },
          message: `Unknown tile ${JSON.stringify(tile)}.`,
        });
      } else if (tile === "P") {
        playerCount += 1;
      } else if (tile === "E") {
        enemyCount += 1;
      }
    });
  });

  if (playerCount !== 1) {
    issues.push({
      code: "PLAYER_COUNT",
      levelId: level.id,
      message: `Expected one player, received ${playerCount}.`,
    });
  }
  if (enemyCount !== 1) {
    issues.push({
      code: "ENEMY_COUNT",
      levelId: level.id,
      message: `Expected one enemy, received ${enemyCount}.`,
    });
  }

  const validOptimalMoves = Number.isInteger(level.optimalMoves) && level.optimalMoves >= 1;
  if (!validOptimalMoves) {
    issues.push({
      code: "INVALID_OPTIMAL_MOVES",
      levelId: level.id,
      message: "optimalMoves must be a positive integer.",
    });
  }

  const hasUnknown = issues.some((issue) => issue.code === "UNKNOWN_TILE");
  const canParse = !emptyMap && rectangular && !hasUnknown && playerCount === 1 && enemyCount === 1;
  let connected = false;

  if (canParse) {
    const board = parseLevel(level);
    const walkable = walkablePositions(board);
    const first = walkable[0];
    const visited = new Set<string>();
    if (first !== undefined) {
      visited.add(positionKey(first));
      const queue = [first];
      let queueIndex = 0;
      while (queueIndex < queue.length) {
        const current = queue[queueIndex];
        queueIndex += 1;
        if (current === undefined) {
          break;
        }

        for (const direction of DIRECTIONS) {
          const next = movePosition(current, direction);
          const tile = board.tiles[next.row]?.[next.col];
          const key = positionKey(next);
          if (tile !== undefined && isWalkableTile(tile) && !visited.has(key)) {
            visited.add(key);
            queue.push(next);
          }
        }
      }
    }

    connected = visited.size === walkable.length;
    if (!connected) {
      issues.push({
        code: "DISCONNECTED_WALKABLE",
        levelId: level.id,
        message: "All walkable tiles must belong to one connected component.",
      });
    }
  }

  if (canParse && connected) {
    const topology = analyzeLevelTopology(level);
    if (topology.cycleRank < 1) {
      issues.push({
        code: "NO_WALKABLE_LOOP",
        levelId: level.id,
        message: "The walkable graph must contain at least one loop.",
      });
    }
    if (!topology.playerInLoopCore || !topology.enemyInLoopCore) {
      issues.push({
        code: "ACTOR_OUTSIDE_LOOP",
        levelId: level.id,
        message: "The cat and mouse must both start inside the walkable loop core.",
      });
    }
    if (topology.deadEnds > 0) {
      issues.push({
        code: "WALKABLE_DEAD_END",
        levelId: level.id,
        message: "Loop stages must not contain walkable dead ends.",
      });
    }
    if (topology.junctions < 2) {
      issues.push({
        code: "INSUFFICIENT_DECISION_POINTS",
        levelId: level.id,
        message: "Loop stages must contain at least two decision-point junctions.",
      });
    }

    const solution = solveLevel(level);
    if (solution === null) {
      issues.push({
        code: "UNSOLVABLE",
        levelId: level.id,
        message: "The level cannot be solved from its initial state.",
      });
    } else if (validOptimalMoves && solution.moves !== level.optimalMoves) {
      issues.push({
        code: "OPTIMAL_MISMATCH",
        levelId: level.id,
        message: `Solver found ${solution.moves} moves, expected ${level.optimalMoves}.`,
      });
    }
  }

  return result(issues);
}

export function validateLevelSet(levels: readonly LevelDefinition[]): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (levels.length !== LEVEL_IDS.length) {
    issues.push({
      code: "LEVEL_COUNT",
      message: `Expected ${LEVEL_IDS.length} levels, received ${levels.length}.`,
    });
  }

  const counts = new Map<LevelId, number>();
  levels.forEach((level) => counts.set(level.id, (counts.get(level.id) ?? 0) + 1));
  counts.forEach((count, id) => {
    if (count > 1) {
      issues.push({
        code: "DUPLICATE_LEVEL_ID",
        levelId: id,
        message: `Level id ${id} appears ${count} times.`,
      });
    }
  });

  LEVEL_IDS.forEach((id, index) => {
    if (!counts.has(id)) {
      issues.push({
        code: "MISSING_LEVEL_ID",
        levelId: id,
        message: `Level id ${id} is missing.`,
      });
    }
    if (levels[index]?.id !== id) {
      issues.push({
        code: "LEVEL_ORDER",
        levelId: levels[index]?.id,
        message: `Level index ${index} must contain ${id}.`,
      });
    }
  });

  levels.forEach((level) => issues.push(...validateLevel(level).issues));
  levels.forEach((level, index) => {
    const previous = levels[index - 1];
    if (previous !== undefined && level.optimalMoves <= previous.optimalMoves) {
      issues.push({
        code: "NON_INCREASING_DIFFICULTY",
        levelId: level.id,
        message: `${level.id} must require more optimal moves than ${previous.id}.`,
      });
    }
  });
  return result(issues);
}
