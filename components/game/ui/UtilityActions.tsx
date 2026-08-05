"use client";

import type { Ref } from "react";

import { IconButton } from "./IconButton";
import styles from "./GameUI.module.css";

export type UtilityActionsLayout = "vertical" | "horizontal";

export interface UtilityActionsProps {
  onUndo: () => void;
  onRestart: () => void;
  onHelp: () => void;
  onStageSelect?: () => void;
  layout?: UtilityActionsLayout;
  disabled?: boolean;
  undoDisabled?: boolean;
  restartDisabled?: boolean;
  helpDisabled?: boolean;
  stageSelectDisabled?: boolean;
  helpButtonRef?: Ref<HTMLButtonElement>;
  className?: string;
}

export function UtilityActions({
  onUndo,
  onRestart,
  onHelp,
  onStageSelect,
  layout = "horizontal",
  disabled = false,
  undoDisabled = false,
  restartDisabled = false,
  helpDisabled = false,
  stageSelectDisabled = false,
  helpButtonRef,
  className,
}: UtilityActionsProps) {
  const classes = [
    styles.utilityActions,
    layout === "vertical"
      ? styles.utilityActionsVertical
      : styles.utilityActionsHorizontal,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      aria-label="ゲーム操作"
      className={classes}
      data-layout={layout}
      role="group"
    >
      <IconButton
        disabled={disabled || undoDisabled}
        icon="undo"
        onClick={onUndo}
      />
      <IconButton
        disabled={disabled || restartDisabled}
        icon="restart"
        onClick={onRestart}
      />
      <IconButton
        buttonRef={helpButtonRef}
        disabled={disabled || helpDisabled}
        icon="help"
        onClick={onHelp}
      />
      <IconButton
        aria-label="ステージ選択へ戻る"
        disabled={disabled || stageSelectDisabled || onStageSelect === undefined}
        icon="close"
        onClick={onStageSelect}
        title="ステージ選択へ戻る"
      />
    </div>
  );
}
