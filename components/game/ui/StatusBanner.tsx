import styles from "./GameUI.module.css";

export type StatusTone = "neutral" | "invalid" | "success";

export interface StatusBannerProps {
  message: string;
  tone?: StatusTone;
  announce?: boolean;
  className?: string;
}

export function StatusBanner({
  message,
  tone = "neutral",
  announce = true,
  className,
}: StatusBannerProps) {
  const classes = [
    styles.statusBanner,
    styles[`status${tone[0].toUpperCase()}${tone.slice(1)}`],
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const patternCount = tone === "success" ? 3 : tone === "invalid" ? 2 : 1;

  return (
    <div
      aria-atomic={announce ? "true" : undefined}
      aria-live={announce ? "polite" : undefined}
      className={classes}
      data-figma-node-id="88:7306"
      data-tone={tone}
      role={announce ? "status" : undefined}
    >
      <span aria-hidden="true" className={styles.toneIndicator} />
      <span className={styles.statusMessage}>{message}</span>
      {Array.from({ length: patternCount }, (_, index) => (
        <span
          aria-hidden="true"
          className={styles.tonePattern}
          data-pattern-index={index + 1}
          key={index}
        />
      ))}
    </div>
  );
}
