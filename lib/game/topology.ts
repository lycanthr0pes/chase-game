import { DIRECTIONS, movePosition, positionKey } from "./directions";
import { isWalkablePosition, parseLevel, walkablePositions } from "./map";
import type { LevelDefinition, Position } from "./types";

export interface LevelTopology {
  readonly walkableTiles: number;
  readonly edges: number;
  readonly cycleRank: number;
  readonly deadEnds: number;
  readonly junctions: number;
  readonly loopCoreTiles: number;
  readonly playerInLoopCore: boolean;
  readonly enemyInLoopCore: boolean;
}

function adjacentKeys(level: LevelDefinition): ReadonlyMap<string, readonly string[]> {
  const board = parseLevel(level);
  const graph = new Map<string, readonly string[]>();

  for (const position of walkablePositions(board)) {
    graph.set(
      positionKey(position),
      DIRECTIONS.map((direction) => movePosition(position, direction))
        .filter((candidate) => isWalkablePosition(board, candidate))
        .map(positionKey),
    );
  }

  return graph;
}

function findLoopCore(graph: ReadonlyMap<string, readonly string[]>): ReadonlySet<string> {
  const remaining = new Set(graph.keys());
  const degree = new Map(
    Array.from(graph, ([key, neighbors]) => [key, neighbors.length] as const),
  );
  const queue = Array.from(degree, ([key, count]) => ({ key, count })).filter(
    ({ count }) => count < 2,
  );

  for (let index = 0; index < queue.length; index += 1) {
    const item = queue[index];
    if (item === undefined || !remaining.delete(item.key)) {
      continue;
    }

    for (const neighbor of graph.get(item.key) ?? []) {
      if (!remaining.has(neighbor)) {
        continue;
      }
      const nextDegree = (degree.get(neighbor) ?? 0) - 1;
      degree.set(neighbor, nextDegree);
      if (nextDegree === 1) {
        queue.push({ key: neighbor, count: nextDegree });
      }
    }
  }

  return remaining;
}

function contains(core: ReadonlySet<string>, position: Position): boolean {
  return core.has(positionKey(position));
}

export function analyzeLevelTopology(level: LevelDefinition): LevelTopology {
  const board = parseLevel(level);
  const graph = adjacentKeys(level);
  const degrees = Array.from(graph.values(), (neighbors) => neighbors.length);
  const edges = degrees.reduce((total, degree) => total + degree, 0) / 2;
  const loopCore = findLoopCore(graph);

  return {
    walkableTiles: graph.size,
    edges,
    cycleRank: edges - graph.size + 1,
    deadEnds: degrees.filter((degree) => degree <= 1).length,
    junctions: degrees.filter((degree) => degree >= 3).length,
    loopCoreTiles: loopCore.size,
    playerInLoopCore: contains(loopCore, board.playerStart),
    enemyInLoopCore: contains(loopCore, board.enemyStart),
  };
}
