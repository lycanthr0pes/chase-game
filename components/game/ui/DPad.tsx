"use client";

import { useEffect } from "react";

import type { Direction } from "@/lib/game";

import { PixelIcon } from "./PixelIcon";
import styles from "./GameUI.module.css";

const DIRECTION_ORDER = ["up", "right", "down", "left"] as const;

const DIRECTION_LABELS = {
  up: "上へ移動",
  right: "右へ移動",
  down: "下へ移動",
  left: "左へ移動",
} as const satisfies Record<Direction, string>;

const KEY_DIRECTIONS = {
  ArrowUp: "up",
  ArrowRight: "right",
  ArrowDown: "down",
  ArrowLeft: "left",
  w: "up",
  d: "right",
  s: "down",
  a: "left",
} as const satisfies Record<string, Direction>;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function isModalTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest('[role="dialog"][aria-modal="true"]') !== null
  );
}

export function directionForKeyboardKey(key: string): Direction | undefined {
  const normalizedKey = key.length === 1 ? key.toLowerCase() : key;
  return KEY_DIRECTIONS[normalizedKey as keyof typeof KEY_DIRECTIONS];
}

export function useDirectionalKeyboard(
  onMove: (direction: Direction) => void,
  disabled = false,
): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      const direction = directionForKeyboardKey(event.key);

      if (
        direction === undefined ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        isEditableTarget(event.target) ||
        isModalTarget(event.target)
      ) {
        return;
      }

      event.preventDefault();
      if (disabled || event.repeat) {
        return;
      }
      onMove(direction);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [disabled, onMove]);
}

export interface DPadProps {
  onMove: (direction: Direction) => void;
  disabled?: boolean;
  keyboardEnabled?: boolean;
  className?: string;
}

export function DPad({
  onMove,
  disabled = false,
  keyboardEnabled = true,
  className,
}: DPadProps) {
  useDirectionalKeyboard(onMove, disabled || !keyboardEnabled);

  const classes = className ? `${styles.dPad} ${className}` : styles.dPad;

  return (
    <div
      aria-label="方向操作"
      className={classes}
      data-figma-node-id="70:3358"
      role="group"
    >
      {DIRECTION_ORDER.map((direction) => (
        <button
          aria-label={DIRECTION_LABELS[direction]}
          className={`${styles.directionButton} ${styles[`direction${direction[0].toUpperCase()}${direction.slice(1)}`]}`}
          data-direction={direction}
          data-figma-node-id="69:3277"
          disabled={disabled}
          key={direction}
          onClick={() => onMove(direction)}
          type="button"
        >
          <PixelIcon icon={direction} />
          <span aria-hidden="true" className={styles.hoverHighlight} />
          <span aria-hidden="true" className={styles.disabledPatternA} />
          <span aria-hidden="true" className={styles.disabledPatternB} />
        </button>
      ))}
    </div>
  );
}
