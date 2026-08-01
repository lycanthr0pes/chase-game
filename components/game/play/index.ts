export { GamePlay, type GamePlayProps } from "./GamePlay";
export { PlayBoard, type PlayBoardProps } from "./PlayBoard";
export {
  createPlayBoardProps,
  createPlayBoardSummary,
  createPlayTerrain,
  type CreatePlayBoardPropsOptions,
} from "./play-board-adapter";
export {
  createPlaySession,
  getPlayInputGate,
  reducePlaySession,
  type PlayInputGate,
  type PlayOutcome,
  type PlaySession,
  type PlaySessionAction,
  type PlaySessionTransition,
  type PlayTransitionStatus,
} from "./play-session";
export {
  REDUCED_MOTION_QUERY,
  usePrefersReducedMotion,
} from "./use-prefers-reduced-motion";
