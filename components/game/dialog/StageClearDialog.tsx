"use client";

import { PixelHeading } from "@/components/game/a11y";
import { Button, CatHoodDecor } from "@/components/game/ui";

import {
  ModalDialog,
  type DialogLayout,
  type ModalStateHandler,
} from "./ModalDialog";
import styles from "./Dialog.module.css";

export type StageClearNextActionLabel =
  | "次のステージ"
  | "ゲームクリアへ";

export interface StageClearDialogProps {
  open: boolean;
  moves: number;
  bestMoves: number;
  onNextStage: () => void;
  onReplay: () => void;
  onStageSelect: () => void;
  layout?: DialogLayout;
  isNewBest?: boolean;
  nextActionLabel?: StageClearNextActionLabel;
  onModalState?: ModalStateHandler;
}

export function StageClearDialog({
  open,
  moves,
  bestMoves,
  onNextStage,
  onReplay,
  onStageSelect,
  layout = "desktop",
  isNewBest = false,
  nextActionLabel = "次のステージ",
  onModalState,
}: StageClearDialogProps) {
  const resultLabel = `今回${moves}手、自己ベスト${bestMoves}手${isNewBest ? "、ベスト更新" : ""}`;

  return (
    <ModalDialog
      ariaLabel="ステージクリア"
      escapeAction="block"
      initialFocusOrder={1}
      layout={layout}
      onModalState={onModalState}
      open={open}
      sourceNodeId={layout === "mobile" ? "118:17405" : "118:16073"}
      variant="stage-clear"
    >
      <CatHoodDecor
        scale={layout === "mobile" ? 1 : 2}
        variant="result"
      />
      <div className={styles.catHoodDialogContent}>
        <div className={styles.titleRow}>
          <PixelHeading heading="stage-clear" level={2} />
        </div>
        <p className={styles.bodyCopy}>
          ネズミをつかまえました！ 記録を確認して次へ進みましょう。
        </p>
        <div className={styles.resultRow}>
          <div
            aria-label={resultLabel}
            className={`${styles.resultCard} ${isNewBest ? styles.resultCardNewBest : ""}`}
            role="group"
          >
            <div className={styles.resultContent}>
              <div className={styles.resultPrimaryRow}>
                <span>今回</span>
                <span className={styles.resultNumber}>{moves}</span>
                <span>手</span>
              </div>
              <div className={styles.resultSecondaryRow}>
                <span>自己ベスト</span>
                <span className={styles.resultNumber}>{bestMoves}</span>
                <span>手</span>
              </div>
            </div>
            {isNewBest ? (
              <>
                <span className={styles.newBestBadge}>ベスト更新！</span>
                <span aria-hidden="true" className={styles.newBestPatternOne} />
                <span aria-hidden="true" className={styles.newBestPatternTwo} />
                <span aria-hidden="true" className={styles.newBestPatternThree} />
              </>
            ) : null}
          </div>
        </div>
        <div className={styles.dialogActions}>
          <Button data-modal-focus-order="1" onClick={onNextStage}>
            {nextActionLabel}
          </Button>
          <Button
            data-modal-focus-order="2"
            onClick={onReplay}
            variant="secondary"
          >
            もう一度
          </Button>
          <Button
            data-modal-focus-order="3"
            onClick={onStageSelect}
            variant="secondary"
          >
            ステージ選択
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
