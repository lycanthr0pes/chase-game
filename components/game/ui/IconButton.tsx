"use client";

import type { ButtonHTMLAttributes, Ref } from "react";

import { PixelIcon } from "./PixelIcon";
import styles from "./GameUI.module.css";

export type UtilityIcon = "undo" | "restart" | "help" | "close";

export const ICON_BUTTON_LABELS = {
  undo: "1手戻す",
  restart: "最初からやり直す",
  help: "遊び方を開く",
  close: "閉じる",
} as const satisfies Record<UtilityIcon, string>;

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: UtilityIcon;
  buttonRef?: Ref<HTMLButtonElement>;
}

export function IconButton({
  icon,
  className,
  buttonRef,
  type = "button",
  "aria-label": ariaLabel = ICON_BUTTON_LABELS[icon],
  ...buttonProps
}: IconButtonProps) {
  const classes = className
    ? `${styles.iconButton} ${className}`
    : styles.iconButton;

  return (
    <button
      {...buttonProps}
      aria-label={ariaLabel}
      className={classes}
      data-figma-node-id="66:3300"
      data-icon={icon}
      ref={buttonRef}
      type={type}
    >
      <PixelIcon icon={icon} />
      <span aria-hidden="true" className={styles.hoverHighlight} />
      <span aria-hidden="true" className={styles.disabledPatternA} />
      <span aria-hidden="true" className={styles.disabledPatternB} />
    </button>
  );
}
