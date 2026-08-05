export { DIRECTIONS, DIRECTION_DELTAS, movePosition, positionsEqual } from "./directions";
export {
  assertGameState,
  createInitialState,
  resolveTurn,
  restartStage,
  undoTurn,
} from "./engine";
export { chooseEnemyMove, shortestPathLength } from "./enemy-ai";
export { LEVEL_IDS, LEVELS } from "./levels";
export {
  isInside,
  isTile,
  isWalkablePosition,
  isWalkableTile,
  parseLevel,
  tileAt,
  walkablePositions,
  type ParsedLevel,
} from "./map";
export { assertProgress, completeStage, enterGameCleared } from "./progression";
export { solveLevel } from "./solver";
export { analyzeLevelTopology, type LevelTopology } from "./topology";
export type {
  Direction,
  GamePhase,
  GameState,
  LevelDefinition,
  LevelId,
  LevelValidationCode,
  Position,
  ProgressDecodeResult,
  ProgressStatus,
  ProgressV2,
  SolveResult,
  Tile,
  TurnEvent,
  TurnResult,
  TurnSnapshot,
  ValidationIssue,
  ValidationResult,
} from "./types";
export { GameInvariantError, type GameInvariantCode } from "./types";
export { validateLevel, validateLevelSet } from "./validation";
