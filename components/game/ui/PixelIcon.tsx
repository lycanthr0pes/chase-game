import {
  PIXEL_ASSET_MANIFEST,
  withDeploymentBasePath,
} from "@/lib/visual";

import styles from "./GameUI.module.css";

export type PixelIconName = keyof typeof PIXEL_ASSET_MANIFEST.icons;

export interface PixelIconProps {
  icon: PixelIconName;
  className?: string;
}

export function PixelIcon({ icon, className }: PixelIconProps) {
  const asset = PIXEL_ASSET_MANIFEST.icons[icon];
  const classes = className
    ? `${styles.pixelIcon} ${className}`
    : styles.pixelIcon;

  return (
    <span
      aria-hidden="true"
      className={classes}
      data-figma-node-id={asset.figmaNodeId}
      data-icon={icon}
      style={{
        backgroundImage: `url("${withDeploymentBasePath(asset.path)}")`,
      }}
    />
  );
}
