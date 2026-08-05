import Image from "next/image";

import {
  PIXEL_ASSET_MANIFEST,
  withDeploymentBasePath,
  type PixelHeading as PixelHeadingName,
  type PixelScale,
} from "@/lib/visual";

import styles from "./A11y.module.css";

export const PIXEL_HEADING_COPY = {
  title: "猫とネズミの おいかけっこ",
  "stage-select": "ステージをえらぶ",
  help: "あそびかた",
  "stage-clear": "ステージクリア",
  "game-clear": "ゲームクリア",
} as const satisfies Record<PixelHeadingName, string>;

export type PixelHeadingLevel = 1 | 2;

export interface PixelHeadingProps {
  heading: PixelHeadingName;
  level: PixelHeadingLevel;
  scale?: PixelScale;
  className?: string;
}

export function PixelHeading({
  heading,
  level,
  scale = 1,
  className,
}: PixelHeadingProps) {
  if (level !== 1 && level !== 2) {
    throw new RangeError("Pixel heading level must be 1 or 2.");
  }
  if (scale !== 1 && scale !== 2) {
    throw new RangeError("Pixel heading scale must be exactly 1 or 2.");
  }

  const HeadingElement = level === 1 ? "h1" : "h2";
  const asset = PIXEL_ASSET_MANIFEST.headings[heading];
  const copy = PIXEL_HEADING_COPY[heading];
  const classes = className
    ? `${styles.heading} ${className}`
    : styles.heading;

  return (
    <HeadingElement
      className={classes}
      data-figma-node-id={asset.figmaNodeId}
      data-heading={heading}
      data-scale={scale}
      tabIndex={-1}
    >
      <span className={styles.visuallyHidden}>{copy}</span>
      <Image
        alt=""
        aria-hidden="true"
        className={styles.pixelImage}
        draggable={false}
        height={asset.height * scale}
        loading="eager"
        src={withDeploymentBasePath(asset.path)}
        unoptimized
        width={asset.width * scale}
      />
    </HeadingElement>
  );
}
