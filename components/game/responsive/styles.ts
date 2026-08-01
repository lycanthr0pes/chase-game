import styles from "./ResponsiveGameLayout.module.css";

export const responsiveLayoutClassNames = {
  viewport: styles.viewport,
  shell: styles.shell,
  boardArea: styles.boardArea,
  sideRail: styles.sideRail,
} as const;
