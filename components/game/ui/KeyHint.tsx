import { PixelIcon } from "./PixelIcon";
import styles from "./GameUI.module.css";

export type KeyHintKey =
  | "arrow-up"
  | "arrow-right"
  | "arrow-down"
  | "arrow-left"
  | "W"
  | "D"
  | "S"
  | "A";

export type KeyHintState = "default" | "active";

const KEY_HINT_LABELS = {
  "arrow-up": "上矢印キー",
  "arrow-right": "右矢印キー",
  "arrow-down": "下矢印キー",
  "arrow-left": "左矢印キー",
  W: "Wキー",
  D: "Dキー",
  S: "Sキー",
  A: "Aキー",
} as const satisfies Record<KeyHintKey, string>;

const ARROW_ICON = {
  "arrow-up": "up",
  "arrow-right": "right",
  "arrow-down": "down",
  "arrow-left": "left",
} as const;

export interface KeyHintProps {
  keyName: KeyHintKey;
  state?: KeyHintState;
  className?: string;
}

export function KeyHint({
  keyName,
  state = "default",
  className,
}: KeyHintProps) {
  const classes = [
    styles.keyHint,
    state === "active" ? styles.keyHintActive : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const arrowIcon = ARROW_ICON[keyName as keyof typeof ARROW_ICON];

  return (
    <kbd
      className={classes}
      data-figma-node-id="73:3446"
      data-key={keyName}
      data-state={state}
    >
      <span className={styles.visuallyHidden}>
        {KEY_HINT_LABELS[keyName]}
      </span>
      {arrowIcon === undefined ? (
        <span aria-hidden="true" className={styles.keyHintLetter}>
          {keyName}
        </span>
      ) : (
        <PixelIcon icon={arrowIcon} />
      )}
    </kbd>
  );
}
