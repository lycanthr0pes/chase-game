"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { PixelIcon, type PixelIconName } from "./PixelIcon";
import styles from "./GameUI.module.css";

export type ButtonVariant = "primary" | "secondary";
export type ButtonSize = "compact" | "standard";
export type ButtonWidth = "hug" | "fill";

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  width?: ButtonWidth;
  leadingIcon?: PixelIconName;
}

export function Button({
  children,
  variant = "primary",
  size = "standard",
  width = "hug",
  leadingIcon,
  className,
  type = "button",
  ...buttonProps
}: ButtonProps) {
  const classes = [
    styles.button,
    styles[`button${variant === "primary" ? "Primary" : "Secondary"}`],
    styles[`button${size === "standard" ? "Standard" : "Compact"}`],
    width === "fill" ? styles.buttonFill : styles.buttonHug,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...buttonProps}
      className={classes}
      data-figma-node-id={variant === "primary" ? "61:3080" : "61:3214"}
      data-size={size}
      data-variant={variant}
      data-width={width}
      type={type}
    >
      {leadingIcon === undefined ? null : (
        <span aria-hidden="true" className={styles.buttonIconFrame}>
          <PixelIcon icon={leadingIcon} />
        </span>
      )}
      <span className={styles.buttonLabel}>{children}</span>
      <span aria-hidden="true" className={styles.hoverHighlight} />
      <span aria-hidden="true" className={styles.disabledPatternA} />
      <span aria-hidden="true" className={styles.disabledPatternB} />
    </button>
  );
}
