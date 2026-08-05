import type { CSSProperties } from "react";

import {
  PIXEL_ASSET_MANIFEST,
  withDeploymentBasePath,
  type CatHoodVariant,
  type PixelScale,
} from "@/lib/visual";

import styles from "./CatHoodDecor.module.css";

export interface CatHoodDecorProps {
  variant: CatHoodVariant;
  scale?: PixelScale;
  className?: string;
}

/**
 * One coherent, Figma-authored cat-costume hood around its host frame.
 * The transparent center is intentionally left unfilled by the nine-slice;
 * the host surface remains visible underneath it. Facial features are absent.
 */
export function CatHoodDecor({
  variant,
  scale = 1,
  className,
}: CatHoodDecorProps) {
  const classes = [styles.decor, className].filter(Boolean).join(" ");
  const asset = PIXEL_ASSET_MANIFEST.decorations.catHood[variant];
  const { outset, slice } = asset;
  const style = {
    "--cat-hood-image": `url("${withDeploymentBasePath(asset.path)}")`,
    "--cat-hood-source-slice-top": slice.top,
    "--cat-hood-source-slice-right": slice.right,
    "--cat-hood-source-slice-bottom": slice.bottom,
    "--cat-hood-source-slice-left": slice.left,
    "--cat-hood-source-outset-top": `${outset.top}px`,
    "--cat-hood-source-outset-right": `${outset.right}px`,
    "--cat-hood-source-outset-bottom": `${outset.bottom}px`,
    "--cat-hood-source-outset-left": `${outset.left}px`,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      className={classes}
      data-cat-hood-decor="true"
      data-figma-node-id={asset.figmaNodeId}
      data-nine-slice={`${slice.top} ${slice.right} ${slice.bottom} ${slice.left}`}
      data-outset={`${outset.top} ${outset.right} ${outset.bottom} ${outset.left}`}
      data-scale={scale}
      data-variant={variant}
      style={style}
    />
  );
}
