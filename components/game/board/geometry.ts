import { DIRECTION_DELTAS, type Direction } from "@/lib/game";
import {
  CAPTURE_FRAME_ORDER,
  PIXEL_ASSET_MANIFEST,
  SPRITE_CELL_SIZE,
  type CaptureFrame,
  type CharacterVisual,
  type MovementJump,
  type PixelScale,
  type SpriteFrame,
} from "@/lib/visual";

const BOARD_FRAME_SIZE = 4;
const MOVEMENT_JUMP_SIZE = 8;

export interface BoardGeometry {
  scale: PixelScale;
  cellSize: number;
  frameSize: number;
  contentWidth: number;
  contentHeight: number;
  width: number;
  height: number;
}

export interface ActorMovement {
  direction: Direction;
  jump: MovementJump;
}

export interface ActorSpriteGeometry {
  size: number;
  backgroundWidth: number;
  backgroundHeight: number;
  backgroundX: number;
  backgroundY: number;
  offsetX: number;
  offsetY: number;
}

export interface CaptureSpriteGeometry {
  size: number;
  backgroundWidth: number;
  backgroundHeight: number;
  backgroundX: number;
  backgroundY: 0;
}

export function assertPixelScale(scale: number): asserts scale is PixelScale {
  if (scale !== 1 && scale !== 2) {
    throw new RangeError("Pixel scale must be exactly 1 or 2.");
  }
}

function assertBoardDimension(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 1 || value > 9) {
    throw new RangeError(`${name} must be an integer from 1 through 9.`);
  }
}

function assertMovementJump(jump: number): asserts jump is MovementJump {
  if (!Number.isInteger(jump) || jump < 0 || jump > 4) {
    throw new RangeError("Movement jump must be an integer from 0 through 4.");
  }
}

export function getBoardGeometry(
  rows: number,
  columns: number,
  scale: PixelScale,
): BoardGeometry {
  assertPixelScale(scale);
  assertBoardDimension(rows, "Board rows");
  assertBoardDimension(columns, "Board columns");

  const cellSize = SPRITE_CELL_SIZE * scale;
  const frameSize = BOARD_FRAME_SIZE * scale;
  const contentWidth = columns * cellSize;
  const contentHeight = rows * cellSize;

  return {
    scale,
    cellSize,
    frameSize,
    contentWidth,
    contentHeight,
    width: contentWidth + frameSize * 2,
    height: contentHeight + frameSize * 2,
  };
}

export function getActorSpriteGeometry(
  character: CharacterVisual,
  facing: Direction,
  frame: SpriteFrame,
  scale: PixelScale,
  movement?: ActorMovement,
): ActorSpriteGeometry {
  assertPixelScale(scale);

  const directionRow = PIXEL_ASSET_MANIFEST.directions.indexOf(facing);
  const frameColumn = PIXEL_ASSET_MANIFEST.frames.indexOf(frame);
  const asset = PIXEL_ASSET_MANIFEST.actors[character];
  const size = SPRITE_CELL_SIZE * scale;
  let offsetX = 0;
  let offsetY = 0;

  if (directionRow < 0 || frameColumn < 0) {
    throw new RangeError("Actor direction and frame must exist in the manifest.");
  }

  if (movement !== undefined) {
    assertMovementJump(movement.jump);
    const delta = DIRECTION_DELTAS[movement.direction];
    const distance = movement.jump * MOVEMENT_JUMP_SIZE * scale;
    offsetX = delta.col * distance;
    offsetY = delta.row * distance;
  }

  return {
    size,
    backgroundWidth: asset.width * scale,
    backgroundHeight: asset.height * scale,
    backgroundX: -frameColumn * size,
    backgroundY: -directionRow * size,
    offsetX,
    offsetY,
  };
}

export function getCaptureSpriteGeometry(
  frame: CaptureFrame,
  scale: PixelScale,
): CaptureSpriteGeometry {
  assertPixelScale(scale);

  const frameColumn = CAPTURE_FRAME_ORDER.indexOf(frame);
  const asset = PIXEL_ASSET_MANIFEST.capture;
  const size = SPRITE_CELL_SIZE * scale;

  if (frameColumn < 0) {
    throw new RangeError("Capture frame must exist in the manifest.");
  }

  return {
    size,
    backgroundWidth: asset.width * scale,
    backgroundHeight: asset.height * scale,
    backgroundX: -frameColumn * size,
    backgroundY: 0,
  };
}
