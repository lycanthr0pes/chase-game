import styles from "./GameUI.module.css";

export type HUDLayout = "horizontal" | "stacked";
export type HUDPhase = "cat-turn" | "mouse-turn" | "cleared";

export interface HUDProps {
  stage: number;
  moves: number;
  bestMoves?: number;
  phase?: HUDPhase;
  layout?: HUDLayout;
  className?: string;
}

type MetricKind = "stage" | "moves";

function Metric({
  kind,
  label,
  value,
}: {
  kind: MetricKind;
  label: string;
  value: number;
}) {
  return (
    <div className={styles.hudMetric} data-metric={kind}>
      <span className={styles.hudMetricLabel}>{label}</span>
      <span className={styles.hudMetricValue}>{value}</span>
    </div>
  );
}

export function HUD({
  stage,
  moves,
  bestMoves,
  phase = "cat-turn",
  layout = "horizontal",
  className,
}: HUDProps) {
  const classes = [
    styles.hud,
    layout === "stacked" ? styles.hudStacked : styles.hudHorizontal,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      aria-label="ゲーム情報"
      className={classes}
      data-figma-node-id="84:7281"
      data-layout={layout}
      data-phase={phase}
      role="group"
    >
      <div className={styles.hudMetrics}>
        <Metric kind="stage" label="ステージ" value={stage} />
        <Metric kind="moves" label="手数" value={moves} />
      </div>
      <div className={styles.bestMetric} data-metric="best">
        <span aria-hidden="true" className={styles.hudBestIndicator} />
        <div className={styles.hudBestContent}>
          <span className={styles.hudBestLabel}>自己ベスト</span>
          <span className={styles.hudBestValue}>
            {bestMoves === undefined ? "未記録" : `${bestMoves} 手`}
          </span>
        </div>
      </div>
    </div>
  );
}
