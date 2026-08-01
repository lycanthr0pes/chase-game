"use client";

import type { ButtonHTMLAttributes } from "react";

import styles from "./GameUI.module.css";

export type StageProgress = "locked" | "unlocked" | "current" | "completed";

const PROGRESS_LABELS = {
  locked: "ロック中",
  unlocked: "未クリア",
  current: "いまのステージ",
  completed: "クリア済み",
} as const satisfies Record<StageProgress, string>;

export interface StageCardProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "children" | "onClick" | "onSelect"
  > {
  stage: number;
  progress: StageProgress;
  bestMoves?: number;
  onSelect?: (stage: number) => void;
}

export function StageCard({
  stage,
  progress,
  bestMoves,
  onSelect,
  disabled = false,
  className,
  type = "button",
  "aria-label": ariaLabel,
  ...buttonProps
}: StageCardProps) {
  const isCompleted = progress === "completed";
  const isDisabled = disabled || progress === "locked";
  const bestLabel =
    isCompleted && bestMoves !== undefined ? `、ベスト${bestMoves}手` : "";
  const accessibleName =
    ariaLabel ?? `ステージ${stage}、${PROGRESS_LABELS[progress]}${bestLabel}`;
  const classes = className
    ? `${styles.stageCard} ${className}`
    : styles.stageCard;

  return (
    <button
      {...buttonProps}
      aria-current={progress === "current" ? "step" : undefined}
      aria-label={accessibleName}
      className={classes}
      data-figma-node-id="87:7568"
      data-progress={progress}
      disabled={isDisabled}
      onClick={() => onSelect?.(stage)}
      type={type}
    >
      <span className={styles.stageCardContent}>
        <span className={styles.stageRow}>
          <span className={styles.stageLabel}>ステージ</span>
          <span className={styles.stageNumber}>{stage}</span>
        </span>
        <span className={styles.progressLabel}>{PROGRESS_LABELS[progress]}</span>
        {isCompleted ? (
          <span className={styles.bestRow}>
            <span className={styles.bestLabel}>ベスト</span>
            <span className={styles.bestNumber}>
              {bestMoves ?? "--"}
              <span>手</span>
            </span>
          </span>
        ) : null}
      </span>
      <span aria-hidden="true" className={styles.hoverHighlight} />
      <span aria-hidden="true" className={styles.disabledPatternA} />
      <span aria-hidden="true" className={styles.disabledPatternB} />
    </button>
  );
}
