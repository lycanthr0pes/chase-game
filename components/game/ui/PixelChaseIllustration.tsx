import type { CSSProperties } from "react";

import { getActorSpriteGeometry } from "@/components/game/board";
import {
  PIXEL_ASSET_MANIFEST,
  SPRITE_CELL_SIZE,
  withDeploymentBasePath,
  type CharacterVisual,
  type PixelScale,
} from "@/lib/visual";

import styles from "./GameUI.module.css";

export interface PixelChaseIllustrationProps {
  scale: PixelScale;
  className?: string;
}

function actorStyle(
  character: CharacterVisual,
  cellIndex: number,
  scale: PixelScale,
): CSSProperties {
  const geometry = getActorSpriteGeometry(
    character,
    "right",
    "idle",
    scale,
  );
  const asset = PIXEL_ASSET_MANIFEST.actors[character];

  return {
    left: `${cellIndex * geometry.size}px`,
    width: `${geometry.size}px`,
    height: `${geometry.size}px`,
    backgroundImage: `url("${withDeploymentBasePath(asset.path)}")`,
    backgroundSize: `${geometry.backgroundWidth}px ${geometry.backgroundHeight}px`,
    backgroundPosition: `${geometry.backgroundX}px ${geometry.backgroundY}px`,
  };
}

export function PixelChaseIllustration({
  scale,
  className,
}: PixelChaseIllustrationProps) {
  // Seven 32px cells fit the approved mobile hood opening exactly. The
  // desktop 2x illustration keeps its registered six-floor composition.
  const floorCount = 6;
  const cellSize = SPRITE_CELL_SIZE * scale;
  const classes = className
    ? `${styles.pixelChaseIllustration} ${className}`
    : styles.pixelChaseIllustration;
  const tileStyle = (kind: "floor" | "wall"): CSSProperties => ({
    width: `${cellSize}px`,
    height: `${cellSize}px`,
    backgroundImage: `url("${withDeploymentBasePath(PIXEL_ASSET_MANIFEST.tiles[kind].path)}")`,
    backgroundSize: `${cellSize}px ${cellSize}px`,
  });

  return (
    <div
      aria-hidden="true"
      className={classes}
      data-figma-node-id={scale === 1 ? "111:756" : "110:312"}
      data-scale={scale}
      style={{
        width: `${(floorCount + 1) * cellSize}px`,
        height: `${cellSize}px`,
      }}
    >
      {Array.from({ length: floorCount }, (_, index) => (
        <span
          className={styles.illustrationTile}
          data-kind="floor"
          key={`floor:${index}`}
          style={tileStyle("floor")}
        />
      ))}
      <span
        className={styles.illustrationTile}
        data-kind="wall"
        style={tileStyle("wall")}
      />
      <span
        className={styles.illustrationActor}
        data-character="cat"
        style={actorStyle("cat", 1, scale)}
      />
      <span
        className={styles.illustrationActor}
        data-character="mouse"
        style={actorStyle("mouse", floorCount - 1, scale)}
      />
    </div>
  );
}
