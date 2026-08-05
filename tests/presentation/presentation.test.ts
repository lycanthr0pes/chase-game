import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { GameState, TurnEvent, TurnSnapshot } from "@/lib/game/types";
import {
  PresentationTimelinePlayer,
  createIdlePresentation,
  createTurnPresentationPlan,
  deriveInitialFacings,
  reconstructFacings,
} from "@/lib/visual/presentation";

const before = {
  player: { row: 2, col: 1 },
  enemy: { row: 2, col: 3 },
};

describe("presentation facings", () => {
  it("faces horizontally when horizontal and vertical distances tie", () => {
    expect(
      deriveInitialFacings({ row: 1, col: 1 }, { row: 3, col: 3 }),
    ).toEqual({ cat: "right", mouse: "left" });
  });

  it("faces vertically when the vertical distance is greater", () => {
    expect(
      deriveInitialFacings({ row: 4, col: 2 }, { row: 1, col: 1 }),
    ).toEqual({ cat: "up", mouse: "down" });
  });

  it("reconstructs the most recent movement direction after Undo", () => {
    const history: TurnSnapshot[] = [
      {
        player: { row: 2, col: 1 },
        enemy: { row: 2, col: 3 },
        turnCount: 0,
        phase: "playing",
      },
      {
        player: { row: 1, col: 1 },
        enemy: { row: 3, col: 3 },
        turnCount: 1,
        phase: "playing",
      },
    ];

    expect(
      reconstructFacings(
        before.player,
        before.enemy,
        history,
        {
          player: { row: 1, col: 2 },
          enemy: { row: 3, col: 3 },
        },
      ),
    ).toEqual({ cat: "right", mouse: "down" });
  });
});

describe("turn presentation plans", () => {
  const facings = { cat: "right", mouse: "left" } as const;

  it("shows an invalid input unlocked for 160ms and preserves facings", () => {
    const plan = createTurnPresentationPlan(
      before,
      [{ type: "invalidMove", direction: "up" }],
      facings,
      4,
    );

    expect(plan.facings).toEqual(facings);
    expect(plan.timeline.durationMs).toBe(160);
    expect(plan.timeline.frames[0]?.state).toMatchObject({
      phase: "blocked",
      inputLocked: false,
      epoch: 4,
    });
    expect(plan.timeline.frames[1]).toMatchObject({
      atMs: 160,
      state: {
        phase: "idle",
        inputLocked: false,
        epoch: 4,
      },
    });
  });

  it("moves the cat and mouse simultaneously in integer movement jumps", () => {
    const events: TurnEvent[] = [
      {
        type: "playerMoved",
        from: before.player,
        to: { row: 1, col: 1 },
      },
      {
        type: "enemyMoved",
        from: before.enemy,
        to: { row: 3, col: 3 },
      },
    ];
    const plan = createTurnPresentationPlan(before, events, facings, 8);

    expect(plan.timeline.durationMs).toBe(160);
    expect(plan.timeline.frames.map((frame) => frame.atMs)).toEqual([
      0, 40, 80, 120, 160,
    ]);
    expect(
      plan.timeline.frames.slice(0, 4).map((frame) => [
        frame.state.phase,
        frame.state.cat.jump,
        frame.state.cat.frame,
        frame.state.mouse.jump,
        frame.state.mouse.frame,
      ]),
    ).toEqual([
      ["actorsMove", 0, "idle", 0, "idle"],
      ["actorsMove", 1, "stepA", 1, "stepA"],
      ["actorsMove", 2, "stepB", 2, "stepB"],
      ["actorsMove", 3, "stepA", 3, "stepA"],
    ]);
    expect(plan.timeline.frames[3]?.state).toMatchObject({
      phase: "actorsMove",
      inputLocked: true,
      cat: { jump: 3, frame: "stepA", facing: "up" },
      mouse: { jump: 3, frame: "stepA", facing: "down" },
    });
    expect(plan.timeline.frames.at(-1)?.state).toMatchObject({
      phase: "idle",
      inputLocked: false,
      cat: { facing: "up" },
      mouse: { facing: "down" },
    });
  });

  it("finishes after the cat movement when the mouse stays", () => {
    const plan = createTurnPresentationPlan(
      before,
      [
        {
          type: "playerMoved",
          from: before.player,
          to: { row: 1, col: 1 },
        },
        { type: "enemyStayed", at: before.enemy },
      ],
      facings,
      1,
    );

    expect(plan.timeline.durationMs).toBe(160);
    expect(plan.facings).toEqual({ cat: "up", mouse: "left" });
    expect(plan.timeline.frames.at(-1)?.state).toMatchObject({
      phase: "idle",
      mouse: { facing: "left", jump: 0, frame: "idle" },
    });
  });

  it("plays four capture frames and holds frame four", () => {
    const captureAt = { row: 2, col: 2 };
    const plan = createTurnPresentationPlan(
      before,
      [
        { type: "playerMoved", from: before.player, to: captureAt },
        { type: "captured", at: captureAt },
      ],
      facings,
      2,
    );

    expect(plan.timeline.durationMs).toBe(400);
    expect(
      plan.timeline.frames
        .filter((frame) => frame.state.phase === "capture")
        .map((frame) => [frame.atMs, frame.state.captureFrame]),
    ).toEqual([
      [160, 1],
      [220, 2],
      [280, 3],
      [340, 4],
    ]);
    expect(plan.timeline.frames.at(-1)?.state).toMatchObject({
      phase: "captured",
      captureFrame: 4,
      inputLocked: false,
      cat: { from: captureAt, to: captureAt },
      mouse: { from: captureAt, to: captureAt },
    });
  });

  it("skips intermediate frames for reduced motion", () => {
    const plan = createTurnPresentationPlan(
      before,
      [
        {
          type: "playerMoved",
          from: before.player,
          to: { row: 1, col: 1 },
        },
        {
          type: "enemyMoved",
          from: before.enemy,
          to: { row: 3, col: 3 },
        },
      ],
      facings,
      3,
      true,
    );

    expect(plan.timeline).toMatchObject({ durationMs: 0 });
    expect(plan.timeline.frames).toHaveLength(1);
    expect(plan.timeline.frames[0]?.state).toMatchObject({
      phase: "idle",
      inputLocked: false,
      cat: { from: { row: 1, col: 1 }, to: { row: 1, col: 1 } },
      mouse: { from: { row: 3, col: 3 }, to: { row: 3, col: 3 } },
    });
  });
});

describe("PresentationTimelinePlayer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("invalidates queued callbacks when a new epoch starts", () => {
    const player = new PresentationTimelinePlayer();
    const state = {
      stageIndex: 0,
      player: before.player,
      enemy: before.enemy,
      turnCount: 0,
      phase: "playing",
      history: [],
    } satisfies GameState;
    const first = createTurnPresentationPlan(
      before,
      [
        {
          type: "playerMoved",
          from: before.player,
          to: { row: 1, col: 1 },
        },
        { type: "enemyStayed", at: before.enemy },
      ],
      deriveInitialFacings(state.player, state.enemy),
      1,
    );
    const frames: string[] = [];

    player.play(first.timeline, (next) => frames.push(next.phase));
    expect(frames).toEqual(["catMove"]);

    player.cancel();
    vi.advanceTimersByTime(500);
    expect(frames).toEqual(["catMove"]);
  });

  it("releases the input lock after the 160ms cat-only movement", () => {
    const player = new PresentationTimelinePlayer();
    const plan = createTurnPresentationPlan(
      before,
      [
        {
          type: "playerMoved",
          from: before.player,
          to: { row: 1, col: 1 },
        },
        { type: "enemyStayed", at: before.enemy },
      ],
      { cat: "right", mouse: "left" },
      1,
    );
    const received: Array<{ at: number; phase: string; locked: boolean }> = [];

    player.play(plan.timeline, (state) => {
      received.push({
        at: vi.getTimerCount() === 0 ? 160 : 0,
        phase: state.phase,
        locked: state.inputLocked,
      });
    });
    expect(received[0]).toMatchObject({ phase: "catMove", locked: true });

    vi.advanceTimersByTime(159);
    expect(received.at(-1)).toMatchObject({ phase: "catMove", locked: true });
    vi.advanceTimersByTime(1);
    expect(received.at(-1)).toMatchObject({ phase: "idle", locked: false });
  });

  it("runs both actors for 160ms and capture through 400ms", () => {
    const player = new PresentationTimelinePlayer();
    const normal = createTurnPresentationPlan(
      before,
      [
        {
          type: "playerMoved",
          from: before.player,
          to: { row: 1, col: 1 },
        },
        {
          type: "enemyMoved",
          from: before.enemy,
          to: { row: 3, col: 3 },
        },
      ],
      { cat: "right", mouse: "left" },
      1,
    );
    let phase = "";
    let locked = false;
    player.play(normal.timeline, (state) => {
      phase = state.phase;
      locked = state.inputLocked;
    });

    vi.advanceTimersByTime(159);
    expect({ phase, locked }).toEqual({ phase: "actorsMove", locked: true });
    vi.advanceTimersByTime(1);
    expect({ phase, locked }).toEqual({ phase: "idle", locked: false });

    const captureAt = { row: 2, col: 2 };
    const capture = createTurnPresentationPlan(
      before,
      [
        { type: "playerMoved", from: before.player, to: captureAt },
        { type: "captured", at: captureAt },
      ],
      { cat: "right", mouse: "left" },
      2,
    );
    let captureFrame: number | null = null;
    player.play(capture.timeline, (state) => {
      phase = state.phase;
      locked = state.inputLocked;
      captureFrame = state.captureFrame;
    });

    vi.advanceTimersByTime(399);
    expect({ phase, locked, captureFrame }).toEqual({
      phase: "capture",
      locked: true,
      captureFrame: 4,
    });
    vi.advanceTimersByTime(1);
    expect({ phase, locked, captureFrame }).toEqual({
      phase: "captured",
      locked: false,
      captureFrame: 4,
    });
  });

  it("cancels a turn and snaps to a fresh idle state on Restart", () => {
    const player = new PresentationTimelinePlayer();
    const plan = createTurnPresentationPlan(
      before,
      [
        {
          type: "playerMoved",
          from: before.player,
          to: { row: 1, col: 1 },
        },
        { type: "enemyStayed", at: before.enemy },
      ],
      { cat: "right", mouse: "left" },
      1,
    );
    let current = plan.timeline.frames[0]?.state;
    player.play(plan.timeline, (state) => {
      current = state;
    });

    const epoch = player.cancel();
    current = createIdlePresentation(before, { cat: "right", mouse: "left" }, epoch);
    vi.runAllTimers();

    expect(current).toMatchObject({
      phase: "idle",
      inputLocked: false,
      captureFrame: null,
      epoch,
      cat: { from: before.player, to: before.player, frame: "idle", jump: 0 },
      mouse: { from: before.enemy, to: before.enemy, frame: "idle", jump: 0 },
    });
  });

  it("cleans up timers when disposed", () => {
    const player = new PresentationTimelinePlayer();
    const plan = createTurnPresentationPlan(
      before,
      [
        {
          type: "playerMoved",
          from: before.player,
          to: { row: 1, col: 1 },
        },
        { type: "enemyStayed", at: before.enemy },
      ],
      { cat: "right", mouse: "left" },
      1,
    );
    const frames: string[] = [];

    player.play(plan.timeline, (next) => frames.push(next.phase));
    player.dispose();
    vi.runAllTimers();

    expect(frames).toEqual(["catMove"]);
    expect(player.epoch).toBe(2);
  });
});
