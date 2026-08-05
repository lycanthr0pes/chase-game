import type { BoardActorView, BoardProps, TerrainKind } from "@/components/game/board";
import { createActorPositionSummary } from "@/components/game/a11y";
import {
  parseLevel,
  type LevelDefinition,
  type Tile,
} from "@/lib/game";
import {
  directionBetween,
  type CharacterPresentationState,
  type PixelScale,
  type PresentationPhase,
} from "@/lib/visual";

import type { PlayOutcome, PlaySession } from "./play-session";

function terrainForTile(tile: Tile): TerrainKind {
  switch (tile) {
    case "#":
      return "wall";
    case "O":
      return "obstacle";
    case ".":
    case "P":
    case "E":
      return "floor";
  }
}

export function createPlayTerrain(
  level: LevelDefinition,
): readonly (readonly TerrainKind[])[] {
  return parseLevel(level).tiles.map((row) => row.map(terrainForTile));
}

function actorView(
  actor: CharacterPresentationState,
): BoardActorView {
  const movementDirection = directionBetween(actor.from, actor.to);

  return {
    character: actor.character,
    position: { ...actor.from },
    facing: actor.facing,
    frame: actor.frame,
    ...(movementDirection === null
      ? {}
      : {
          movement: {
            direction: movementDirection,
            jump: actor.jump,
          },
        }),
  };
}

function currentStateSummary(
  phase: PresentationPhase,
  outcome: PlayOutcome,
): string {
  switch (phase) {
    case "catMove":
      return "猫が移動中です。";
    case "actorsMove":
      return "猫とネズミが同時に移動中です。";
    case "capture":
      return "猫がネズミを捕まえています。";
    case "captured":
      return "猫がネズミを捕まえました。";
    case "blocked":
      return "その方向には進めません。猫の番です。";
    case "idle":
      switch (outcome) {
        case "enemyStayed":
          return "ネズミは待機しました。猫の番です。";
        case "undo":
          return "1手戻しました。猫の番です。";
        case "restart":
          return "ステージを初期状態へ戻しました。猫の番です。";
        case "captured":
          return "猫がネズミを捕まえました。";
        case "ready":
        case "invalidMove":
        case "enemyMoved":
          return "猫の番です。";
      }
  }
}

export function createPlayBoardSummary(
  session: PlaySession,
  rows: number,
  columns: number,
): string {
  return [
    createActorPositionSummary({
      rows,
      columns,
      cat: session.game.player,
      mouse: session.game.enemy,
    }),
    `手数${session.game.turnCount}。`,
    currentStateSummary(session.presentation.phase, session.outcome),
  ].join("");
}

export interface CreatePlayBoardPropsOptions {
  levels: readonly LevelDefinition[];
  session: PlaySession;
  scale: PixelScale;
  className?: string;
}

export function createPlayBoardProps({
  levels,
  session,
  scale,
  className,
}: CreatePlayBoardPropsOptions): BoardProps {
  const level = levels[session.game.stageIndex];
  if (level === undefined) {
    throw new RangeError("Play session stage is outside the level registry.");
  }

  const terrain = createPlayTerrain(level);
  const rows = terrain.length;
  const columns = terrain[0]?.length ?? 0;
  const presentation = session.presentation;
  const state =
    presentation.phase === "captured"
      ? "captured"
      : presentation.inputLocked
        ? "locked"
        : "ready";
  const capture =
    presentation.captureFrame === null
      ? undefined
      : {
          position: { ...presentation.cat.from },
          frame: presentation.captureFrame,
        };

  return {
    terrain,
    actors: [actorView(presentation.cat), actorView(presentation.mouse)],
    ...(capture === undefined ? {} : { capture }),
    ...(presentation.phase === "blocked" &&
    session.blockedPosition !== null
      ? { blockedPosition: { ...session.blockedPosition } }
      : {}),
    scale,
    state,
    summary: createPlayBoardSummary(session, rows, columns),
    ...(className === undefined ? {} : { className }),
  };
}
