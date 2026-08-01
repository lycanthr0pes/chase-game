"use client";

import type { RefObject } from "react";

import { PixelHeading } from "@/components/game/a11y";
import { Button, IconButton, KeyHint } from "@/components/game/ui";

import {
  ModalDialog,
  type DialogLayout,
  type ModalStateHandler,
} from "./ModalDialog";
import styles from "./Dialog.module.css";

const ARROW_KEYS = [
  "arrow-up",
  "arrow-right",
  "arrow-down",
  "arrow-left",
] as const;
const WASD_KEYS = ["W", "D", "S", "A"] as const;

export interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
  layout?: DialogLayout;
  onModalState?: ModalStateHandler;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

export function HelpDialog({
  open,
  onClose,
  layout = "desktop",
  onModalState,
  returnFocusRef,
}: HelpDialogProps) {
  return (
    <ModalDialog
      ariaLabel="あそびかた"
      escapeAction="close"
      initialFocusOrder={1}
      layout={layout}
      onModalState={onModalState}
      onRequestClose={onClose}
      open={open}
      returnFocusRef={returnFocusRef}
      sourceNodeId={layout === "mobile" ? "97:7595" : "97:7300"}
      variant="help"
    >
      <div className={styles.titleRow}>
        <PixelHeading heading="help" level={2} />
        <IconButton
          data-modal-focus-order="1"
          icon="close"
          onClick={onClose}
        />
      </div>
      <p className={styles.bodyCopy}>
        猫を1マス動かすと、ネズミも1マス逃げます。壁や障害物、行き止まりを使って追い詰めましょう。
      </p>
      <p className={`${styles.bodyCopy} ${styles.compactCopy}`}>
        ネズミは、移動後の猫から壁込み最短距離が最大になる隣のマスへ逃げます。同率なら上→右→下→左を選びます。
      </p>
      <p className={`${styles.bodyCopy} ${styles.compactCopy}`}>
        記号: P＝猫 / E＝ネズミ / #＝壁 / O＝障害物 / .＝床
      </p>
      <div className={styles.controlLegend}>
        <p className={styles.legendLabel}>矢印キー / WASD</p>
        <div aria-label="矢印キー" className={styles.keyRow} role="group">
          {ARROW_KEYS.map((keyName) => (
            <KeyHint key={keyName} keyName={keyName} />
          ))}
        </div>
        <div aria-label="WASDキー" className={styles.keyRow} role="group">
          {WASD_KEYS.map((keyName) => (
            <KeyHint key={keyName} keyName={keyName} />
          ))}
        </div>
      </div>
      <p className={`${styles.bodyCopy} ${styles.compactCopy}`}>
        同じ方向のD-padでも操作できます。無効な移動はターンを消費しません。
      </p>
      <div className={styles.dialogActions}>
        <Button
          data-modal-focus-order="2"
          onClick={onClose}
          variant="secondary"
        >
          とじる
        </Button>
      </div>
    </ModalDialog>
  );
}
