"use client";

import { Button, IconButton } from "@/components/game/ui";

import {
  ModalDialog,
  type DialogLayout,
  type ModalStateHandler,
} from "./ModalDialog";
import styles from "./Dialog.module.css";

export interface ProgressResetDialogProps {
  open: boolean;
  onCancel: () => void;
  onReset: () => void;
  layout?: DialogLayout;
  onModalState?: ModalStateHandler;
}

export function ProgressResetDialog({
  open,
  onCancel,
  onReset,
  layout = "desktop",
  onModalState,
}: ProgressResetDialogProps) {
  return (
    <ModalDialog
      ariaLabel="進行をリセット？"
      escapeAction="close"
      initialFocusOrder={1}
      layout={layout}
      onModalState={onModalState}
      onRequestClose={onCancel}
      open={open}
      sourceNodeId={layout === "mobile" ? "99:8138" : "99:8046"}
      variant="confirm-reset"
    >
      <div className={styles.titleRow}>
        <h2 className={styles.liveTitle}>進行をリセット？</h2>
        <IconButton
          data-modal-focus-order="3"
          icon="close"
          onClick={onCancel}
        />
      </div>
      <p className={styles.bodyCopy}>
        クリア済みステージとベスト手数を消します。この操作は元に戻せません。
      </p>
      <div className={styles.dialogActions}>
        <Button
          data-modal-focus-order="1"
          onClick={onCancel}
          variant="secondary"
        >
          キャンセル
        </Button>
        <Button data-modal-focus-order="2" onClick={onReset}>
          リセット
        </Button>
      </div>
    </ModalDialog>
  );
}
