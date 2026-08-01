import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  PlayBoard,
  createPlayBoardProps,
  createPlaySession,
  reducePlaySession,
  type PlaySessionTransition,
} from "@/components/game/play";
import { LEVELS, type LevelDefinition } from "@/lib/game";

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

afterEach(cleanup);

function frameAt(transition: PlaySessionTransition, atMs: number) {
  const frame = transition.timeline?.frames.find((item) => item.atMs === atMs);
  if (frame === undefined) {
    throw new Error(`Expected a presentation frame at ${atMs}ms.`);
  }
  return frame.state;
}

describe("PlayBoard", () => {
  it("maps the canonical stage terrain and initial actors at scale 2", () => {
    const session = createPlaySession(LEVELS, 2);
    render(<PlayBoard levels={LEVELS} scale={2} session={session} />);

    const board = screen.getByRole("img", {
      name: "7行7列の盤面。猫は2行6列。ネズミは4行5列。手数0。猫の番です。",
    });
    const tiles = screen.getAllByTestId("board-tile");
    const [cat, mouse] = screen.getAllByTestId("board-actor");

    expect(board).toHaveAttribute("data-scale", "2");
    expect(board).toHaveAttribute("data-state", "ready");
    expect(tiles).toHaveLength(49);
    expect(tiles[12]).toHaveAttribute("data-kind", "floor");
    expect(tiles[16]).toHaveAttribute("data-kind", "obstacle");
    expect(cat).toHaveAttribute("data-character", "cat");
    expect(cat).toHaveStyle({
      gridColumnStart: "6",
      gridRowStart: "2",
      backgroundPosition: "0px -128px",
    });
    expect(mouse).toHaveAttribute("data-character", "mouse");
    expect(mouse).toHaveStyle({
      gridColumnStart: "5",
      gridRowStart: "4",
      backgroundPosition: "0px 0px",
    });
  });

  it("maps a timeline frame to an integer actor offset and locked board", () => {
    const move = reducePlaySession(
      WAIT_LEVELS,
      createPlaySession(WAIT_LEVELS, 0),
      { type: "move", direction: "right" },
    );
    const middle = reducePlaySession(WAIT_LEVELS, move.session, {
      type: "presentationFrame",
      presentation: frameAt(move, 80),
    }).session;

    render(<PlayBoard levels={WAIT_LEVELS} scale={1} session={middle} />);

    const board = screen.getByRole("img", {
      name: "5行5列の盤面。猫は2行3列。ネズミは3行3列。手数1。猫が移動中です。",
    });
    const [cat, mouse] = within(
      screen.getByTestId("board-actor-layer"),
    ).getAllByTestId("board-actor");

    expect(board).toHaveAttribute("data-state", "locked");
    expect(board).toHaveAttribute("aria-busy", "true");
    expect(cat).toHaveStyle({
      gridColumnStart: "2",
      gridRowStart: "2",
      left: "16px",
      top: "0px",
      backgroundPosition: "-64px -32px",
    });
    expect(mouse).toHaveStyle({
      gridColumnStart: "3",
      gridRowStart: "3",
      left: "0px",
      top: "0px",
    });
  });

  it("keeps the board ready and updates its summary for invalid input", () => {
    const invalid = reducePlaySession(
      WAIT_LEVELS,
      createPlaySession(WAIT_LEVELS, 0),
      { type: "move", direction: "left" },
    );

    const { rerender } = render(
      <PlayBoard
        levels={WAIT_LEVELS}
        scale={1}
        session={invalid.session}
      />,
    );

    const board = screen.getByRole("img", {
      name: /手数0。その方向には進めません。猫の番です。/,
    });
    const [cat, mouse] = screen.getAllByTestId("board-actor");

    expect(board).toHaveAttribute("data-state", "ready");
    expect(board).not.toHaveAttribute("aria-busy");
    expect(cat).toHaveStyle({ gridColumnStart: "2", gridRowStart: "2" });
    expect(mouse).toHaveStyle({ gridColumnStart: "3", gridRowStart: "3" });
    expect(screen.getByTestId("board-blocked-feedback")).toHaveStyle({
      gridColumnStart: "1",
      gridRowStart: "2",
      width: "32px",
      height: "32px",
    });

    const idle = reducePlaySession(WAIT_LEVELS, invalid.session, {
      type: "presentationFrame",
      presentation: frameAt(invalid, 160),
    }).session;
    rerender(<PlayBoard levels={WAIT_LEVELS} scale={1} session={idle} />);

    expect(screen.queryByTestId("board-blocked-feedback")).not.toBeInTheDocument();
  });

  it("renders wait, Undo, and Restart outcomes without changing pixel scale", () => {
    const initial = createPlaySession(WAIT_LEVELS, 0);
    const move = reducePlaySession(WAIT_LEVELS, initial, {
      type: "move",
      direction: "right",
      reducedMotion: true,
    });
    const { rerender } = render(
      <PlayBoard levels={WAIT_LEVELS} scale={1} session={move.session} />,
    );

    expect(screen.getByRole("img")).toHaveAccessibleName(
      /ネズミは待機しました。猫の番です。/,
    );

    const undo = reducePlaySession(WAIT_LEVELS, move.session, {
      type: "undo",
    });
    rerender(
      <PlayBoard levels={WAIT_LEVELS} scale={1} session={undo.session} />,
    );
    expect(screen.getByRole("img")).toHaveAccessibleName(
      /手数0。1手戻しました。猫の番です。/,
    );

    const restart = reducePlaySession(WAIT_LEVELS, move.session, {
      type: "restart",
    });
    rerender(
      <PlayBoard levels={WAIT_LEVELS} scale={1} session={restart.session} />,
    );
    expect(screen.getByRole("img")).toHaveAccessibleName(
      /手数0。ステージを初期状態へ戻しました。猫の番です。/,
    );
    expect(screen.getByRole("img")).toHaveAttribute("data-scale", "1");
  });

  it("uses only the capture strip during capture and holds frame four", () => {
    const capture = reducePlaySession(
      CAPTURE_LEVELS,
      createPlaySession(CAPTURE_LEVELS, 0),
      { type: "move", direction: "right" },
    );
    const captureFrame = reducePlaySession(CAPTURE_LEVELS, capture.session, {
      type: "presentationFrame",
      presentation: frameAt(capture, 220),
    }).session;
    const { rerender } = render(
      <PlayBoard
        levels={CAPTURE_LEVELS}
        scale={1}
        session={captureFrame}
      />,
    );

    expect(screen.getByRole("img")).toHaveAttribute("data-state", "locked");
    expect(screen.queryByTestId("board-actor")).not.toBeInTheDocument();
    expect(screen.getByTestId("board-capture")).toHaveStyle({
      gridColumnStart: "3",
      gridRowStart: "2",
      backgroundPosition: "-32px 0px",
    });

    const captured = reducePlaySession(CAPTURE_LEVELS, captureFrame, {
      type: "presentationFrame",
      presentation: frameAt(capture, 400),
    }).session;
    rerender(
      <PlayBoard levels={CAPTURE_LEVELS} scale={1} session={captured} />,
    );
    expect(screen.getByRole("img")).toHaveAttribute("data-state", "captured");
    expect(screen.getByRole("img")).toHaveAccessibleName(
      /猫がネズミを捕まえました。/,
    );
    expect(screen.getByTestId("board-capture")).toHaveStyle({
      backgroundPosition: "-96px 0px",
    });
  });
});

describe("createPlayBoardProps", () => {
  it("passes the requested class name through the reusable adapter", () => {
    const props = createPlayBoardProps({
      levels: WAIT_LEVELS,
      session: createPlaySession(WAIT_LEVELS, 0),
      scale: 1,
      className: "board-slot",
    });

    expect(props.className).toBe("board-slot");
    expect(props.terrain[1]).toEqual([
      "wall",
      "floor",
      "floor",
      "floor",
      "wall",
    ]);
  });
});
