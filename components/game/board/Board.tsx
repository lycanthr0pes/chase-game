import type { CSSProperties } from "react";

import type { Direction, Position } from "@/lib/game";
import {
  PIXEL_ASSET_MANIFEST,
  withDeploymentBasePath,
  type CaptureFrame,
  type CharacterVisual,
  type PixelScale,
  type SpriteFrame,
} from "@/lib/visual";

import styles from "./Board.module.css";
import {
  getActorSpriteGeometry,
  getBoardGeometry,
  getCaptureSpriteGeometry,
  type ActorMovement,
} from "./geometry";

export type TerrainKind = "floor" | "wall" | "obstacle";
export type BoardVisualState = "ready" | "locked" | "captured";

export interface BoardActorView {
  character: CharacterVisual;
  position: Position;
  facing: Direction;
  frame: SpriteFrame;
  movement?: ActorMovement;
}

export interface BoardCaptureView {
  position: Position;
  frame: CaptureFrame;
}

export interface BoardProps {
  terrain: readonly (readonly TerrainKind[])[];
  actors?: readonly BoardActorView[];
  capture?: BoardCaptureView;
  blockedPosition?: Position;
  scale: PixelScale;
  state?: BoardVisualState;
  summary: string;
  className?: string;
}

const BLOCKED_MARKERS = [
  { name: "top-left-horizontal", left: 2, top: 2, width: 8, height: 2 },
  { name: "top-left-vertical", left: 2, top: 2, width: 2, height: 8 },
  { name: "top-right-horizontal", left: 22, top: 2, width: 8, height: 2 },
  { name: "top-right-vertical", left: 28, top: 2, width: 2, height: 8 },
  { name: "bottom-left-horizontal", left: 2, top: 28, width: 8, height: 2 },
  { name: "bottom-left-vertical", left: 2, top: 22, width: 2, height: 8 },
  { name: "bottom-right-horizontal", left: 22, top: 28, width: 8, height: 2 },
  { name: "bottom-right-vertical", left: 28, top: 22, width: 2, height: 8 },
] as const;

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

function boardClassName(className: string | undefined): string {
  return className === undefined ? styles.board : `${styles.board} ${className}`;
}

function actorStyle(
  actor: BoardActorView,
  scale: PixelScale,
): CSSProperties {
  const geometry = getActorSpriteGeometry(
    actor.character,
    actor.facing,
    actor.frame,
    scale,
    actor.movement,
  );
  const asset = PIXEL_ASSET_MANIFEST.actors[actor.character];

  return {
    gridColumnStart: actor.position.col + 1,
    gridRowStart: actor.position.row + 1,
    width: `${geometry.size}px`,
    height: `${geometry.size}px`,
    left: `${geometry.offsetX}px`,
    top: `${geometry.offsetY}px`,
    backgroundImage: `url("${withDeploymentBasePath(asset.path)}")`,
    backgroundSize: `${geometry.backgroundWidth}px ${geometry.backgroundHeight}px`,
    backgroundPosition: `${geometry.backgroundX}px ${geometry.backgroundY}px`,
  };
}

function captureStyle(
  capture: BoardCaptureView,
  scale: PixelScale,
): CSSProperties {
  const geometry = getCaptureSpriteGeometry(capture.frame, scale);

  return {
    gridColumnStart: capture.position.col + 1,
    gridRowStart: capture.position.row + 1,
    width: `${geometry.size}px`,
    height: `${geometry.size}px`,
    backgroundImage: `url("${withDeploymentBasePath(PIXEL_ASSET_MANIFEST.capture.path)}")`,
    backgroundSize: `${geometry.backgroundWidth}px ${geometry.backgroundHeight}px`,
    backgroundPosition: `${geometry.backgroundX}px ${geometry.backgroundY}px`,
  };
}

function blockedMarkerStyle(
  marker: (typeof BLOCKED_MARKERS)[number],
  scale: PixelScale,
): CSSProperties {
  return {
    left: `${marker.left * scale}px`,
    top: `${marker.top * scale}px`,
    width: `${marker.width * scale}px`,
    height: `${marker.height * scale}px`,
  };
}

export function Board({
  terrain,
  actors = [],
  capture,
  blockedPosition,
  scale,
  state = "ready",
  summary,
  className,
}: BoardProps) {
  const rows = terrain.length;
  const columns = terrain[0]?.length ?? 0;
  const geometry = getBoardGeometry(rows, columns, scale);

  if (summary.trim().length === 0) {
    throw new TypeError("Board summary must not be empty.");
  }

  for (const row of terrain) {
    if (row.length !== columns) {
      throw new RangeError("Board terrain must be rectangular.");
    }
  }

  const actorCharacters = new Set<CharacterVisual>();
  for (const actor of actors) {
    assertPosition(actor.position, rows, columns, `${actor.character} position`);
    if (actorCharacters.has(actor.character)) {
      throw new RangeError(`Board can render only one ${actor.character}.`);
    }
    actorCharacters.add(actor.character);
  }
  if (capture !== undefined) {
    assertPosition(capture.position, rows, columns, "Capture position");
  }
  if (blockedPosition !== undefined) {
    assertPosition(blockedPosition, rows, columns, "Blocked position");
  }

  const gridStyle: CSSProperties = {
    width: `${geometry.contentWidth}px`,
    height: `${geometry.contentHeight}px`,
    gridTemplateColumns: `repeat(${columns}, ${geometry.cellSize}px)`,
    gridTemplateRows: `repeat(${rows}, ${geometry.cellSize}px)`,
  };
  const outerStyle: CSSProperties = {
    padding: `${geometry.frameSize}px`,
  };

  return (
    <div
      aria-busy={state === "locked" || undefined}
      aria-label={summary}
      className={boardClassName(className)}
      data-cell-size={geometry.cellSize}
      data-figma-node-id="79:8318"
      data-scale={scale}
      data-state={state}
      role="img"
      style={outerStyle}
    >
      <div className={styles.content} style={gridStyle}>
        <div
          aria-hidden="true"
          className={`${styles.layer} ${styles.terrainLayer}`}
          data-testid="board-terrain-layer"
          style={gridStyle}
        >
          {terrain.flatMap((row, rowIndex) =>
            row.map((kind, columnIndex) => {
              const asset = PIXEL_ASSET_MANIFEST.tiles[kind];

              return (
                <div
                  className={styles.tile}
                  data-column={columnIndex}
                  data-kind={kind}
                  data-row={rowIndex}
                  data-testid="board-tile"
                  key={`${rowIndex}:${columnIndex}`}
                  style={{
                    width: `${geometry.cellSize}px`,
                    height: `${geometry.cellSize}px`,
                    backgroundImage: `url("${withDeploymentBasePath(asset.path)}")`,
                    backgroundSize: `${geometry.cellSize}px ${geometry.cellSize}px`,
                  }}
                />
              );
            }),
          )}
        </div>

        <div
          aria-hidden="true"
          className={`${styles.layer} ${styles.feedbackLayer}`}
          data-testid="board-feedback-layer"
          style={gridStyle}
        >
          {blockedPosition === undefined ? null : (
            <div
              className={styles.feedbackCell}
              data-figma-node-id="74:3311"
              data-testid="board-blocked-feedback"
              style={{
                gridColumnStart: blockedPosition.col + 1,
                gridRowStart: blockedPosition.row + 1,
                width: `${geometry.cellSize}px`,
                height: `${geometry.cellSize}px`,
              }}
            >
              {BLOCKED_MARKERS.map((marker) => (
                <span
                  className={styles.blockedMarker}
                  data-marker={marker.name}
                  key={marker.name}
                  style={blockedMarkerStyle(marker, scale)}
                />
              ))}
            </div>
          )}
        </div>

        <div
          aria-hidden="true"
          className={`${styles.layer} ${styles.actorLayer}`}
          data-testid="board-actor-layer"
          style={gridStyle}
        >
          {capture === undefined
            ? actors.map((actor) => (
                <div
                  className={styles.actor}
                  data-character={actor.character}
                  data-testid="board-actor"
                  key={actor.character}
                  style={actorStyle(actor, scale)}
                />
              ))
            : null}
          {capture === undefined ? null : (
            <div
              className={styles.actor}
              data-character="capture"
              data-testid="board-capture"
              style={captureStyle(capture, scale)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
