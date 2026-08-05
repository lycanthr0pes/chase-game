import type {
  Direction,
  GameState,
  Position,
  TurnEvent,
  TurnSnapshot,
} from "../game/types";

export type PixelScale = 1 | 2;
export type CharacterVisual = "cat" | "mouse";
export type SpriteFrame = "idle" | "stepA" | "stepB";
export type PixelHeading =
  | "title"
  | "stage-select"
  | "help"
  | "stage-clear"
  | "game-clear";
export type MovementJump = 0 | 1 | 2 | 3 | 4;
export type CaptureFrame = 1 | 2 | 3 | 4;
export type CatHoodVariant = "standard" | "tall" | "result";

export interface PixelAssetFile {
  path: `/assets/pixel/${string}.png`;
  width: number;
  height: number;
  figmaNodeId: string;
  sha256: string;
}

export interface RepeatingPixelAssetFile extends PixelAssetFile {
  repeat: "repeat";
  logicalScales: readonly [1, 2];
}

export interface PixelEdgeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface CatHoodAssetFile extends PixelAssetFile {
  kind: "nine-slice";
  encodedSha256: string;
  slice: Readonly<PixelEdgeInsets>;
  outset: Readonly<PixelEdgeInsets>;
  contentInset: Readonly<PixelEdgeInsets>;
  logicalScales: readonly [1, 2];
}

export interface CatHoodFrameContract {
  figmaComponentSetNodeId: string;
  sourceWidth: 384;
  variantNodeIds: Readonly<Record<CatHoodVariant, string>>;
  application: Readonly<{
    title: "standard";
    loading: "standard";
    stageSelect: "tall";
    gameClear: "tall";
    stageClear: "result";
  }>;
  renderMode: "single-layer-nine-slice";
  variants: readonly ["standard", "tall", "result"];
  scales: readonly [1, 2];
  assets: Readonly<Record<CatHoodVariant, CatHoodAssetFile>>;
}

interface PixelAssetManifestBase {
  tileSize: 32;
  actorSize: 24;
  directions: readonly ["up", "right", "down", "left"];
  frames: readonly ["idle", "stepA", "stepB"];
  actors: Readonly<Record<CharacterVisual, PixelAssetFile>>;
  favicon: PixelAssetFile;
  capture: PixelAssetFile;
  tiles: Readonly<
    Record<"floor" | "wall" | "obstacle", PixelAssetFile>
  >;
  effects: Readonly<Record<"scrim", PixelAssetFile>>;
  icons: Readonly<
    Record<"undo" | "restart" | "help" | "close" | Direction, PixelAssetFile>
  >;
  headings: Readonly<Record<PixelHeading, PixelAssetFile>>;
}

export interface PixelAssetManifestV1 extends PixelAssetManifestBase {
  version: 1;
}

export interface PixelAssetManifestV2 extends PixelAssetManifestBase {
  version: 2;
  backgrounds: Readonly<Record<"chase", RepeatingPixelAssetFile>>;
}

export interface PixelAssetManifestV3 extends PixelAssetManifestBase {
  version: 3;
  backgrounds: Readonly<Record<"chase", RepeatingPixelAssetFile>>;
  decorations: Readonly<
    Record<"catHood", Readonly<Record<CatHoodVariant, CatHoodAssetFile>>>
  >;
}

export type PixelAssetManifest =
  | PixelAssetManifestV1
  | PixelAssetManifestV2
  | PixelAssetManifestV3;

export type PresentationPhase =
  | "idle"
  | "catMove"
  | "actorsMove"
  | "capture"
  | "captured"
  | "blocked";

export interface CharacterPresentationState {
  character: CharacterVisual;
  from: Position;
  to: Position;
  facing: Direction;
  frame: SpriteFrame;
  jump: MovementJump;
}

export interface PresentationStateBase {
  cat: CharacterPresentationState;
  mouse: CharacterPresentationState;
  epoch: number;
}

export type PresentationState =
  | (PresentationStateBase & {
      phase: "idle" | "blocked";
      captureFrame: null;
      inputLocked: false;
    })
  | (PresentationStateBase & {
      phase: "catMove" | "actorsMove";
      captureFrame: null;
      inputLocked: true;
    })
  | (PresentationStateBase & {
      phase: "capture";
      captureFrame: CaptureFrame;
      inputLocked: true;
    })
  | (PresentationStateBase & {
      phase: "captured";
      captureFrame: 4;
      inputLocked: false;
    });

export interface CharacterFacings {
  cat: Direction;
  mouse: Direction;
}

export interface PresentationTimelineFrame {
  atMs: number;
  state: PresentationState;
}

export interface PresentationTimeline {
  durationMs: number;
  frames: readonly PresentationTimelineFrame[];
}

export interface PresentationPlan {
  facings: CharacterFacings;
  timeline: PresentationTimeline;
}

const MOVE_TIMES = [0, 40, 80, 120, 160] as const;
const MOVE_FRAMES = ["idle", "stepA", "stepB", "stepA", "idle"] as const;
const OPPOSITE_DIRECTION: Readonly<Record<Direction, Direction>> = {
  up: "down",
  right: "left",
  down: "up",
  left: "right",
};

function copyPosition(position: Position): Position {
  return { row: position.row, col: position.col };
}

function positionsEqual(left: Position, right: Position): boolean {
  return left.row === right.row && left.col === right.col;
}

export function directionBetween(
  from: Position,
  to: Position,
): Direction | null {
  const rowDelta = to.row - from.row;
  const colDelta = to.col - from.col;

  if (rowDelta === 0 && colDelta === 0) {
    return null;
  }
  if (rowDelta !== 0 && colDelta !== 0) {
    throw new Error("Actor movement must be orthogonal.");
  }
  if (colDelta > 0) {
    return "right";
  }
  if (colDelta < 0) {
    return "left";
  }
  return rowDelta > 0 ? "down" : "up";
}

export function deriveInitialFacings(
  player: Position,
  enemy: Position,
): CharacterFacings {
  const rowDelta = enemy.row - player.row;
  const colDelta = enemy.col - player.col;
  let cat: Direction;

  if (Math.abs(colDelta) >= Math.abs(rowDelta) && colDelta !== 0) {
    cat = colDelta > 0 ? "right" : "left";
  } else if (rowDelta !== 0) {
    cat = rowDelta > 0 ? "down" : "up";
  } else {
    cat = "down";
  }

  return { cat, mouse: OPPOSITE_DIRECTION[cat] };
}

export function reconstructFacings(
  initialPlayer: Position,
  initialEnemy: Position,
  history: readonly TurnSnapshot[],
  current: Pick<GameState, "player" | "enemy">,
): CharacterFacings {
  const facings = deriveInitialFacings(initialPlayer, initialEnemy);
  let previousPlayer = copyPosition(initialPlayer);
  let previousEnemy = copyPosition(initialEnemy);
  const states = [
    ...history.map((snapshot) => ({
      player: snapshot.player,
      enemy: snapshot.enemy,
    })),
    current,
  ];

  for (const state of states) {
    const playerDirection = directionBetween(previousPlayer, state.player);
    const enemyDirection = directionBetween(previousEnemy, state.enemy);
    if (playerDirection !== null) {
      facings.cat = playerDirection;
    }
    if (enemyDirection !== null) {
      facings.mouse = enemyDirection;
    }
    previousPlayer = copyPosition(state.player);
    previousEnemy = copyPosition(state.enemy);
  }

  return facings;
}

function characterState(
  character: CharacterVisual,
  from: Position,
  to: Position,
  facing: Direction,
  frame: SpriteFrame,
  jump: MovementJump,
): CharacterPresentationState {
  return {
    character,
    from: copyPosition(from),
    to: copyPosition(to),
    facing,
    frame,
    jump,
  };
}

function stationaryCharacter(
  character: CharacterVisual,
  at: Position,
  facing: Direction,
): CharacterPresentationState {
  return characterState(character, at, at, facing, "idle", 0);
}

export function createIdlePresentation(
  state: Pick<GameState, "player" | "enemy">,
  facings: CharacterFacings,
  epoch: number,
): PresentationState {
  return {
    phase: "idle",
    cat: stationaryCharacter("cat", state.player, facings.cat),
    mouse: stationaryCharacter("mouse", state.enemy, facings.mouse),
    captureFrame: null,
    inputLocked: false,
    epoch,
  };
}

function moveCharacter(
  character: CharacterVisual,
  event: Extract<TurnEvent, { type: "playerMoved" | "enemyMoved" }>,
  jump: MovementJump,
): CharacterPresentationState {
  const facing = directionBetween(event.from, event.to);
  if (facing === null) {
    throw new Error("A movement event must change the actor position.");
  }
  return characterState(
    character,
    event.from,
    event.to,
    facing,
    MOVE_FRAMES[jump],
    jump,
  );
}

function capturedState(
  at: Position,
  facings: CharacterFacings,
  epoch: number,
  phase: "capture",
  captureFrame: CaptureFrame,
): PresentationState;
function capturedState(
  at: Position,
  facings: CharacterFacings,
  epoch: number,
  phase: "captured",
  captureFrame: 4,
): PresentationState;
function capturedState(
  at: Position,
  facings: CharacterFacings,
  epoch: number,
  phase: "capture" | "captured",
  captureFrame: CaptureFrame,
): PresentationState {
  const actors = {
    cat: stationaryCharacter("cat", at, facings.cat),
    mouse: stationaryCharacter("mouse", at, facings.mouse),
    epoch,
  };

  if (phase === "capture") {
    return {
      ...actors,
      phase,
      captureFrame,
      inputLocked: true,
    };
  }

  if (captureFrame !== 4) {
    throw new Error("The captured phase must hold capture frame four.");
  }

  return {
    ...actors,
    phase,
    captureFrame,
    inputLocked: false,
  };
}

function finalNormalState(
  player: Position,
  enemy: Position,
  facings: CharacterFacings,
  epoch: number,
): PresentationState {
  return createIdlePresentation({ player, enemy }, facings, epoch);
}

function assertNormalTurnEvents(
  events: readonly TurnEvent[],
): asserts events is readonly [
  Extract<TurnEvent, { type: "playerMoved" }>,
  Extract<TurnEvent, { type: "enemyMoved" | "enemyStayed" | "captured" }>,
] {
  if (
    events.length !== 2 ||
    events[0]?.type !== "playerMoved" ||
    !["enemyMoved", "enemyStayed", "captured"].includes(
      events[1]?.type ?? "",
    )
  ) {
    throw new Error("Turn events do not match the engine event contract.");
  }
}

export function createTurnPresentationPlan(
  before: Pick<GameState, "player" | "enemy">,
  events: readonly TurnEvent[],
  facingsBefore: CharacterFacings,
  epoch: number,
  reducedMotion = false,
): PresentationPlan {
  if (events.length === 1 && events[0]?.type === "invalidMove") {
    const idle = createIdlePresentation(before, facingsBefore, epoch);
    return {
      facings: { ...facingsBefore },
      timeline: {
        durationMs: 160,
        frames: [
          {
            atMs: 0,
            state: {
              phase: "blocked",
              cat: idle.cat,
              mouse: idle.mouse,
              captureFrame: null,
              inputLocked: false,
              epoch,
            },
          },
          {
            atMs: 160,
            state: idle,
          },
        ],
      },
    };
  }

  assertNormalTurnEvents(events);
  const [playerMoved, response] = events;
  const catFacing = directionBetween(playerMoved.from, playerMoved.to);
  if (catFacing === null) {
    throw new Error("The player movement event did not move the cat.");
  }

  const nextFacings: CharacterFacings = {
    cat: catFacing,
    mouse: facingsBefore.mouse,
  };

  if (response.type === "enemyMoved") {
    const mouseFacing = directionBetween(response.from, response.to);
    if (mouseFacing === null) {
      throw new Error("The enemy movement event did not move the mouse.");
    }
    nextFacings.mouse = mouseFacing;

    if (reducedMotion) {
      return {
        facings: nextFacings,
        timeline: {
          durationMs: 0,
          frames: [
            {
              atMs: 0,
              state: finalNormalState(
                playerMoved.to,
                response.to,
                nextFacings,
                epoch,
              ),
            },
          ],
        },
      };
    }

    const frames: PresentationTimelineFrame[] = [];
    for (let jump = 0; jump < 4; jump += 1) {
      frames.push({
        atMs: MOVE_TIMES[jump] ?? 0,
        state: {
          phase: "actorsMove",
          cat: moveCharacter("cat", playerMoved, jump as MovementJump),
          mouse: moveCharacter("mouse", response, jump as MovementJump),
          captureFrame: null,
          inputLocked: true,
          epoch,
        },
      });
    }
    frames.push({
      atMs: 160,
      state: finalNormalState(
        playerMoved.to,
        response.to,
        nextFacings,
        epoch,
      ),
    });
    return { facings: nextFacings, timeline: { durationMs: 160, frames } };
  }

  if (response.type === "captured") {
    if (reducedMotion) {
      return {
        facings: nextFacings,
        timeline: {
          durationMs: 0,
          frames: [
            {
              atMs: 0,
              state: capturedState(
                response.at,
                nextFacings,
                epoch,
                "captured",
                4,
              ),
            },
          ],
        },
      };
    }

    const frames: PresentationTimelineFrame[] = [];
    for (let jump = 0; jump < 4; jump += 1) {
      frames.push({
        atMs: MOVE_TIMES[jump] ?? 0,
        state: {
          phase: "catMove",
          cat: moveCharacter("cat", playerMoved, jump as MovementJump),
          mouse: stationaryCharacter(
            "mouse",
            before.enemy,
            facingsBefore.mouse,
          ),
          captureFrame: null,
          inputLocked: true,
          epoch,
        },
      });
    }
    ([1, 2, 3, 4] as const).forEach((captureFrame, index) => {
      frames.push({
        atMs: 160 + index * 60,
        state: capturedState(
          response.at,
          nextFacings,
          epoch,
          "capture",
          captureFrame,
        ),
      });
    });
    frames.push({
      atMs: 400,
      state: capturedState(
        response.at,
        nextFacings,
        epoch,
        "captured",
        4,
      ),
    });
    return { facings: nextFacings, timeline: { durationMs: 400, frames } };
  }

  if (!positionsEqual(response.at, before.enemy)) {
    throw new Error("The enemy-stayed event must preserve the mouse position.");
  }

  if (reducedMotion) {
    return {
      facings: nextFacings,
      timeline: {
        durationMs: 0,
        frames: [
          {
            atMs: 0,
            state: finalNormalState(
              playerMoved.to,
              response.at,
              nextFacings,
              epoch,
            ),
          },
        ],
      },
    };
  }

  const frames: PresentationTimelineFrame[] = [];
  for (let jump = 0; jump < 4; jump += 1) {
    frames.push({
      atMs: MOVE_TIMES[jump] ?? 0,
      state: {
        phase: "catMove",
        cat: moveCharacter("cat", playerMoved, jump as MovementJump),
        mouse: stationaryCharacter(
          "mouse",
          response.at,
          facingsBefore.mouse,
        ),
        captureFrame: null,
        inputLocked: true,
        epoch,
      },
    });
  }
  frames.push({
    atMs: 160,
    state: finalNormalState(
      playerMoved.to,
      response.at,
      nextFacings,
      epoch,
    ),
  });
  return { facings: nextFacings, timeline: { durationMs: 160, frames } };
}

export interface PresentationTimerApi {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

const browserTimerApi: PresentationTimerApi = {
  setTimeout: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
  clearTimeout: (handle) =>
    globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export class PresentationTimelinePlayer {
  private generation = 0;
  private readonly handles = new Set<unknown>();

  constructor(private readonly timers: PresentationTimerApi = browserTimerApi) {}

  play(
    timeline: PresentationTimeline,
    onFrame: (state: PresentationState) => void,
  ): number {
    this.cancel();
    const generation = this.generation;

    for (const frame of timeline.frames) {
      if (frame.atMs === 0) {
        onFrame(frame.state);
        continue;
      }

      const handle = this.timers.setTimeout(() => {
        this.handles.delete(handle);
        if (generation === this.generation) {
          onFrame(frame.state);
        }
      }, frame.atMs);
      this.handles.add(handle);
    }

    return generation;
  }

  cancel(): number {
    this.generation += 1;
    for (const handle of this.handles) {
      this.timers.clearTimeout(handle);
    }
    this.handles.clear();
    return this.generation;
  }

  dispose(): void {
    this.cancel();
  }

  get epoch(): number {
    return this.generation;
  }
}
