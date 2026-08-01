import styles from "./GameUI.module.css";

export type HUDLayout = "horizontal" | "stacked";
export type HUDPhase = "cat-turn" | "mouse-turn" | "cleared";

const PHASE_LABELS = {
  "cat-turn": "猫の番",
  "mouse-turn": "ネズミが移動中",
  cleared: "つかまえた！",
} as const satisfies Record<HUDPhase, string>;

export interface HUDProps {
  stage: number;
  moves: number;
  phase?: HUDPhase;
  layout?: HUDLayout;
  className?: string;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.hudMetric}>
      <span className={styles.hudMetricLabel}>{label}</span>
      <span className={styles.hudMetricValue}>{value}</span>
    </div>
  );
}

export function HUD({
  stage,
  moves,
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
        <Metric label="ステージ" value={stage} />
        <Metric label="手数" value={moves} />
      </div>
      <div className={styles.phaseBadge}>
        <span aria-hidden="true" className={styles.phaseIndicator} />
        <span className={styles.phaseLabel}>{PHASE_LABELS[phase]}</span>
      </div>
    </div>
  );
}
