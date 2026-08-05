export type Direction = "up" | "right" | "down" | "left";

export interface Position {
  row: number;
  col: number;
}

export type Tile = "#" | "O" | "." | "P" | "E";
export type GamePhase = "playing" | "stageCleared" | "gameCleared";
export type ProgressStatus = "loading" | "ready" | "memoryOnly";

export type LevelId =
  | "stage-01"
  | "stage-02"
  | "stage-03"
  | "stage-04"
  | "stage-05"
  | "stage-06"
  | "stage-07"
  | "stage-08"
  | "stage-09"
  | "stage-10";

export interface LevelDefinition {
  id: LevelId;
  map: readonly string[];
  optimalMoves: number;
}

export interface TurnSnapshot {
  player: Position;
  enemy: Position;
  turnCount: number;
  phase: "playing";
}

export interface GameState {
  stageIndex: number;
  player: Position;
  enemy: Position;
  turnCount: number;
  phase: GamePhase;
  history: readonly TurnSnapshot[];
}

export type TurnEvent =
  | { type: "invalidMove"; direction: Direction }
  | { type: "playerMoved"; from: Position; to: Position }
  | { type: "enemyMoved"; from: Position; to: Position }
  | { type: "enemyStayed"; at: Position }
  | { type: "captured"; at: Position };

export interface TurnResult {
  state: GameState;
  consumedTurn: boolean;
  events: readonly TurnEvent[];
}

export interface ProgressV2 {
  version: 2;
  highestUnlocked: number;
  completed: LevelId[];
  bestMovesByStage: Partial<Record<LevelId, number>>;
}

export type LevelValidationCode =
  | "EMPTY_MAP"
  | "NON_RECTANGULAR"
  | "MAP_TOO_LARGE"
  | "UNKNOWN_TILE"
  | "PLAYER_COUNT"
  | "ENEMY_COUNT"
  | "DISCONNECTED_WALKABLE"
  | "NO_WALKABLE_LOOP"
  | "ACTOR_OUTSIDE_LOOP"
  | "WALKABLE_DEAD_END"
  | "INSUFFICIENT_DECISION_POINTS"
  | "INVALID_OPTIMAL_MOVES"
  | "UNSOLVABLE"
  | "OPTIMAL_MISMATCH"
  | "LEVEL_COUNT"
  | "DUPLICATE_LEVEL_ID"
  | "MISSING_LEVEL_ID"
  | "LEVEL_ORDER"
  | "NON_INCREASING_DIFFICULTY";

export interface ValidationIssue {
  code: LevelValidationCode;
  levelId?: string;
  position?: Position;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: readonly ValidationIssue[];
}

export interface SolveResult {
  moves: number;
  directions: readonly Direction[];
}

export interface ProgressDecodeResult {
  progress: ProgressV2;
  recoveredFromInvalid: boolean;
}

export type GameInvariantCode =
  | "INVALID_STAGE_INDEX"
  | "INVALID_ACTOR_POSITION"
  | "INVALID_PHASE_STATE"
  | "INCOMPLETE_PROGRESS";

export class GameInvariantError extends Error {
  readonly name = "GameInvariantError";

  constructor(
    readonly code: GameInvariantCode,
    message: string,
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
