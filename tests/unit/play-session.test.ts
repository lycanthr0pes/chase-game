import { describe, expect, it } from "vitest";

import {
  createPlaySession,
  getPlayInputGate,
  reducePlaySession,
  type PlaySession,
  type PlaySessionTransition,
} from "@/components/game/play";
import type { LevelDefinition } from "@/lib/game";

const WAIT_LEVELS = [
  {
    id: "stage-01",
    map: ["#####", "#P..#", "#OEO#", "#OOO#", "#####"],
    optimalMoves: 1,
  },
] as const satisfies readonly LevelDefinition[];

const CAPTURE_LEVELS = [
  {
    id: "stage-01",
    map: ["#####", "#PE.#", "#####"],
    optimalMoves: 1,
  },
] as const satisfies readonly LevelDefinition[];

const OPEN_LEVELS = [
  {
    id: "stage-01",
    map: [
      "#######",
      "#.....#",
      "#.P...#",
      "#.....#",
      "#....E#",
      "#######",
    ],
    optimalMoves: 1,
  },
] as const satisfies readonly LevelDefinition[];

const EDGE_LEVELS = [
  {
    id: "stage-01",
    map: ["P.E"],
    optimalMoves: 1,
  },
] as const satisfies readonly LevelDefinition[];

function lastFrame(transition: PlaySessionTransition) {
  const frame = transition.timeline?.frames.at(-1);
  if (frame === undefined) {
    throw new Error("Expected the transition to contain a final frame.");
  }
  return frame.state;
}

function finishTransition(
  levels: readonly LevelDefinition[],
  transition: PlaySessionTransition,
): PlaySession {
  return reducePlaySession(levels, transition.session, {
    type: "presentationFrame",
    presentation: lastFrame(transition),
  }).session;
}

describe("PlaySession", () => {
  it("creates idle actors with the deterministic initial facings", () => {
    const session = createPlaySession(WAIT_LEVELS, 0);

    expect(session.game).toMatchObject({
      player: { row: 1, col: 1 },
      enemy: { row: 2, col: 2 },
      turnCount: 0,
      phase: "playing",
    });
    expect(session.facings).toEqual({ cat: "right", mouse: "left" });
    expect(session.presentation).toMatchObject({
      phase: "idle",
      inputLocked: false,
      epoch: 0,
      cat: { facing: "right", frame: "idle", jump: 0 },
      mouse: { facing: "left", frame: "idle", jump: 0 },
    });
    expect(getPlayInputGate(session)).toEqual({
      inputLocked: false,
      canMove: true,
      canUndo: false,
      canRestart: true,
    });
    expect(() => createPlaySession(WAIT_LEVELS, 0, -1)).toThrow(
      "non-negative integer",
    );
  });

  it("keeps invalid input logical state, facings, history, and controls", () => {
    const before = createPlaySession(WAIT_LEVELS, 0);
    const transition = reducePlaySession(WAIT_LEVELS, before, {
      type: "move",
      direction: "left",
    });

    expect(transition.status).toBe("invalid");
    expect(transition.events).toEqual([
      { type: "invalidMove", direction: "left" },
    ]);
    expect(transition.timeline).toMatchObject({ durationMs: 160 });
    expect(transition.session.game).toBe(before.game);
    expect(transition.session.game).toMatchObject({
      turnCount: 0,
      history: [],
      enemy: { row: 2, col: 2 },
    });
    expect(transition.session.facings).toEqual(before.facings);
    expect(transition.session.presentation).toMatchObject({
      phase: "blocked",
      inputLocked: false,
    });
    expect(transition.session.blockedPosition).toEqual({ row: 1, col: 0 });
    expect(getPlayInputGate(transition.session)).toMatchObject({
      canMove: true,
      canUndo: false,
      canRestart: true,
    });

    const idle = finishTransition(WAIT_LEVELS, transition);
    expect(idle.presentation.phase).toBe("idle");
    expect(idle.blockedPosition).toBeNull();
  });

  it("does not retain an off-board invalid target and clears feedback on a valid move", () => {
    const edge = reducePlaySession(
      EDGE_LEVELS,
      createPlaySession(EDGE_LEVELS, 0),
      { type: "move", direction: "left" },
    );

    expect(edge.status).toBe("invalid");
    expect(edge.session.presentation.phase).toBe("blocked");
    expect(edge.session.blockedPosition).toBeNull();

    const blocked = reducePlaySession(
      WAIT_LEVELS,
      createPlaySession(WAIT_LEVELS, 0),
      { type: "move", direction: "left" },
    ).session;
    const valid = reducePlaySession(WAIT_LEVELS, blocked, {
      type: "move",
      direction: "right",
      reducedMotion: true,
    });

    expect(valid.status).toBe("applied");
    expect(valid.session.blockedPosition).toBeNull();
  });

  it("locks a waiting turn, preserves the mouse facing, then snaps Undo", () => {
    const initial = createPlaySession(WAIT_LEVELS, 0);
    const move = reducePlaySession(WAIT_LEVELS, initial, {
      type: "move",
      direction: "right",
    });

    expect(move.status).toBe("applied");
    expect(move.events[1]).toEqual({
      type: "enemyStayed",
      at: { row: 2, col: 2 },
    });
    expect(move.timeline).toMatchObject({ durationMs: 160 });
    expect(move.session).toMatchObject({
      outcome: "enemyStayed",
      presentation: { phase: "catMove", inputLocked: true },
    });
    expect(move.session.facings).toEqual({ cat: "right", mouse: "left" });
    expect(getPlayInputGate(move.session)).toEqual({
      inputLocked: true,
      canMove: false,
      canUndo: false,
      canRestart: false,
    });

    const ignoredMove = reducePlaySession(WAIT_LEVELS, move.session, {
      type: "move",
      direction: "right",
    });
    expect(ignoredMove).toMatchObject({ status: "ignored", timeline: null });
    expect(ignoredMove.session).toBe(move.session);

    const idle = finishTransition(WAIT_LEVELS, move);
    expect(idle.presentation).toMatchObject({
      phase: "idle",
      mouse: { facing: "left", frame: "idle", jump: 0 },
    });
    expect(getPlayInputGate(idle).canUndo).toBe(true);

    const undo = reducePlaySession(WAIT_LEVELS, idle, { type: "undo" });
    expect(undo).toMatchObject({ status: "applied", timeline: null });
    expect(undo.session).toMatchObject({
      outcome: "undo",
      blockedPosition: null,
      epoch: 0,
      game: {
        player: { row: 1, col: 1 },
        enemy: { row: 2, col: 2 },
        turnCount: 0,
        history: [],
      },
      presentation: {
        phase: "idle",
        cat: { facing: "right" },
        mouse: { facing: "left" },
      },
    });
  });

  it("restarts only while idle and rejects stale presentation callbacks", () => {
    const initial = createPlaySession(WAIT_LEVELS, 0);
    const move = reducePlaySession(WAIT_LEVELS, initial, {
      type: "move",
      direction: "right",
    });

    const lockedRestart = reducePlaySession(WAIT_LEVELS, move.session, {
      type: "restart",
    });
    expect(lockedRestart.status).toBe("ignored");
    expect(lockedRestart.session).toBe(move.session);

    const idle = finishTransition(WAIT_LEVELS, move);
    const restart = reducePlaySession(WAIT_LEVELS, idle, { type: "restart" });
    expect(restart.session).toMatchObject({
      epoch: 1,
      outcome: "restart",
      blockedPosition: null,
      game: { turnCount: 0, history: [] },
      presentation: { phase: "idle", epoch: 1 },
    });

    const stale = reducePlaySession(WAIT_LEVELS, restart.session, {
      type: "presentationFrame",
      presentation: lastFrame(move),
    });
    expect(stale.status).toBe("ignored");
    expect(stale.session).toBe(restart.session);
  });

  it("reconstructs both actor facings from the retained history after Undo", () => {
    const first = finishTransition(
      OPEN_LEVELS,
      reducePlaySession(
        OPEN_LEVELS,
        createPlaySession(OPEN_LEVELS, 0),
        { type: "move", direction: "up", reducedMotion: true },
      ),
    );
    const second = finishTransition(
      OPEN_LEVELS,
      reducePlaySession(OPEN_LEVELS, first, {
        type: "move",
        direction: "right",
        reducedMotion: true,
      }),
    );

    expect(second.facings.cat).toBe("right");
    expect(first.facings.cat).toBe("up");

    const undo = reducePlaySession(OPEN_LEVELS, second, { type: "undo" });
    expect(undo.session.game).toEqual(first.game);
    expect(undo.session.facings).toEqual(first.facings);
    expect(undo.session.presentation).toMatchObject({
      phase: "idle",
      cat: { facing: first.facings.cat },
      mouse: { facing: first.facings.mouse },
    });
  });

  it("uses a final unlocked frame for reduced motion", () => {
    const transition = reducePlaySession(
      WAIT_LEVELS,
      createPlaySession(WAIT_LEVELS, 0),
      { type: "move", direction: "right", reducedMotion: true },
    );

    expect(transition.timeline).toMatchObject({ durationMs: 0 });
    expect(transition.timeline?.frames).toHaveLength(1);
    expect(transition.session.presentation).toMatchObject({
      phase: "idle",
      inputLocked: false,
      cat: { from: { row: 1, col: 2 }, jump: 0 },
      mouse: { from: { row: 2, col: 2 }, facing: "left", jump: 0 },
    });
    expect(getPlayInputGate(transition.session).canMove).toBe(true);
  });

  it("keeps captured sessions out of the movement, Undo, and Restart gates", () => {
    const capture = reducePlaySession(
      CAPTURE_LEVELS,
      createPlaySession(CAPTURE_LEVELS, 0),
      { type: "move", direction: "right" },
    );
    const captured = finishTransition(CAPTURE_LEVELS, capture);

    expect(captured.game.phase).toBe("stageCleared");
    expect(captured.presentation).toMatchObject({
      phase: "captured",
      captureFrame: 4,
      inputLocked: false,
    });
    expect(getPlayInputGate(captured)).toEqual({
      inputLocked: false,
      canMove: false,
      canUndo: false,
      canRestart: false,
    });
    expect(
      reducePlaySession(CAPTURE_LEVELS, captured, { type: "undo" }).status,
    ).toBe("ignored");
    expect(
      reducePlaySession(CAPTURE_LEVELS, captured, { type: "restart" }).status,
    ).toBe("ignored");
  });
});
