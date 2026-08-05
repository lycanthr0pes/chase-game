import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GamePlay } from "@/components/game/play";
import type { LevelDefinition } from "@/lib/game";

const MOVE_LEVELS = [
  {
    id: "stage-01",
    map: ["#####", "#P..#", "#...#", "#..E#", "#####"],
    optimalMoves: 1,
  },
] as const satisfies readonly LevelDefinition[];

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

const TWO_LEVELS = [
  MOVE_LEVELS[0],
  {
    id: "stage-02",
    map: ["#####", "#E.P#", "#####"],
    optimalMoves: 1,
  },
] as const satisfies readonly LevelDefinition[];

function actor(character: "cat" | "mouse"): HTMLElement {
  const match = screen
    .getAllByTestId("board-actor")
    .find((element) => element.getAttribute("data-character") === character);
  if (match === undefined) {
    throw new Error(`Expected the ${character} actor.`);
  }
  return match;
}

function directionButton(direction: "up" | "right" | "down" | "left") {
  return within(screen.getByRole("group", { name: "方向操作" })).getByRole(
    "button",
    {
      name: {
        up: "上へ移動",
        right: "右へ移動",
        down: "下へ移動",
        left: "左へ移動",
      }[direction],
    },
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("GamePlay responsive composition", () => {
  it.each([
    ["mobile", "stacked", "horizontal", "vertical", 1],
    ["compact", "stacked", "horizontal", "vertical", 2],
    ["low-height-landscape", "side-rail", "horizontal", "horizontal", 1],
    ["desktop", "side-rail", "stacked", "horizontal", 2],
  ] as const)(
    "exposes the %s mode contract through four direct layout slots",
    (responsiveMode, arrangement, hudLayout, utilityLayout, scale) => {
      render(
        <GamePlay
          arrangement={arrangement}
          hudLayout={hudLayout}
          levels={MOVE_LEVELS}
          responsiveMode={responsiveMode}
          scale={scale}
          stageIndex={0}
          utilityLayout={utilityLayout}
        />,
      );

      const root = screen.getByTestId("game-play");
      expect(root).toHaveAttribute("data-layout-mode", responsiveMode);
      expect(root).toHaveAttribute("data-arrangement", arrangement);
      expect(root).toHaveAttribute("data-board-geometry", "5x5");
      expect(root).toHaveAttribute("data-pixel-scale", String(scale));
      expect(root).toHaveAttribute("data-utility-layout", utilityLayout);
      expect(
        root.querySelector("[data-cat-hood-decor='true']"),
      ).not.toBeInTheDocument();
      expect(
        Array.from(root.children).map((element) =>
          element.getAttribute("data-layout-slot"),
        ),
      ).toEqual(["board", "hud", "status", "controls"]);
      expect(within(root).queryAllByRole("status")).toHaveLength(0);
      expect(screen.getByRole("status")).toHaveTextContent(
        "ステージ 1 を開始しました。猫を動かしてください。",
      );
      expect(root).not.toContainElement(screen.getByRole("status"));
      expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
      expect(
        root.querySelector("[data-figma-node-id='88:7306']"),
      ).not.toBeInTheDocument();
      expect(
        within(root).getByRole("group", { name: "ゲーム情報" }),
      ).toHaveAttribute("data-layout", hudLayout);
      expect(
        within(root).getByRole("group", { name: "ゲーム操作" }),
      ).toHaveAttribute("data-layout", utilityLayout);
    },
  );

  it("visually hides only the existing status slot in the 320x568 contract", async () => {
    const css = await readFile(
      path.join(
        process.cwd(),
        "components",
        "game",
        "play",
        "GamePlay.module.css",
      ),
      "utf8",
    );

    expect(css).toContain(
      "@media (max-width: 320px) and (max-height: 568px)",
    );
    expect(css).toContain(
      '.gamePlay[data-layout-mode="mobile"] .statusSlot',
    );
    expect(css).toContain('[data-board-geometry="7x7"]');
    expect(css).not.toContain('[data-stage-index="2"]');
    expect(css).toContain("clip: rect(0 0 0 0);");
    expect(css).toContain(
      "border: var(--stroke-thin) solid var(--color-border-subtle);",
    );
    expect(css).toContain("border-radius: var(--radius-soft);");
    expect(css).toContain("var(--color-shadow-soft);");
    const compactRootRule = css.match(
      /@media \(max-width: 320px\) and \(max-height: 568px\)[\s\S]*?\.gamePlay\[data-layout-mode="mobile"\]\[data-arrangement="stacked"\]\s*\{([^}]*)\}/,
    )?.[1];
    expect(compactRootRule).toContain("border: 0;");
    expect(compactRootRule).not.toContain("border-radius");
    expect(compactRootRule).not.toContain("box-shadow");

    render(
      <GamePlay
        levels={MOVE_LEVELS}
        responsiveMode="mobile"
        stageIndex={0}
      />,
    );

    const root = screen.getByTestId("game-play");
    expect(root.querySelectorAll('[data-layout-slot="status"]')).toHaveLength(
      1,
    );
    expect(within(root).queryAllByRole("status")).toHaveLength(0);
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});

describe("GamePlay timeline integration", () => {
  it("moves cat and mouse together through four integer jumps for 160ms", () => {
    render(
      <GamePlay
        bestMoves={9}
        levels={MOVE_LEVELS}
        reducedMotion={false}
        scale={1}
        stageIndex={0}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "猫を動かしてください",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "ステージ 1 を開始しました。猫を動かしてください。",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "ネズミは猫と同時に逃げます。",
    );
    expect(
      screen
        .getByTestId("game-play")
        .querySelector("[data-figma-node-id='88:7306']"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    expect(screen.getByText("自己ベスト").nextSibling).toHaveTextContent(
      "9 手",
    );
    expect(screen.getByRole("button", { name: "1手戻す" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "最初からやり直す" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "遊び方を開く" }),
    ).toBeDisabled();

    fireEvent.click(directionButton("right"));

    const root = screen.getByTestId("game-play");
    expect(root).toHaveAttribute("data-presentation-phase", "actorsMove");
    expect(root).toHaveAttribute("data-input-locked", "true");
    expect(root).toHaveAttribute("aria-busy", "true");
    expect(root).not.toContainElement(screen.getByRole("status"));
    expect(screen.getByRole("status").closest('[aria-busy="true"]')).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(
      "猫とネズミが同時に移動しています。",
    );
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("1");
    expect(actor("cat")).toHaveStyle({ left: "0px", top: "0px" });
    expect(actor("mouse")).toHaveStyle({ left: "0px", top: "0px" });

    for (const expectedOffset of [8, 16, 24]) {
      act(() => vi.advanceTimersByTime(40));
      expect(actor("cat")).toHaveStyle({
        left: `${expectedOffset}px`,
        top: "0px",
      });
      expect(actor("mouse")).toHaveStyle({
        left: "0px",
        top: `${-expectedOffset}px`,
      });
    }

    expect(screen.queryByText("ネズミが逃げています…")).not.toBeInTheDocument();
    expect(screen.queryByText("ネズミが移動中")).not.toBeInTheDocument();
    expect(screen.getByText("自己ベスト").nextSibling).toHaveTextContent(
      "9 手",
    );
    act(() => vi.advanceTimersByTime(39));
    expect(root).toHaveAttribute("data-input-locked", "true");
    act(() => vi.advanceTimersByTime(1));

    expect(root).toHaveAttribute("data-presentation-phase", "idle");
    expect(root).toHaveAttribute("data-input-locked", "false");
    expect(root).not.toHaveAttribute("aria-busy");
    expect(actor("mouse")).toHaveStyle({
      gridColumnStart: "4",
      gridRowStart: "3",
      left: "0px",
      top: "0px",
    });
    expect(directionButton("right")).toBeEnabled();
    expect(screen.getByRole("button", { name: "1手戻す" })).toBeEnabled();
  });

  it("disables every turn control and discards input instead of queuing it", () => {
    render(
      <GamePlay
        levels={MOVE_LEVELS}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    fireEvent.click(directionButton("right"));
    const root = screen.getByTestId("game-play");

    for (const button of within(
      screen.getByRole("group", { name: "方向操作" }),
    ).getAllByRole("button")) {
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }
    const undo = screen.getByRole("button", { name: "1手戻す" });
    const restart = screen.getByRole("button", {
      name: "最初からやり直す",
    });
    expect(undo).toBeDisabled();
    expect(restart).toBeDisabled();
    fireEvent.click(undo);
    fireEvent.click(restart);
    fireEvent.keyDown(window, { key: "ArrowDown" });
    fireEvent.keyDown(window, { key: "w" });

    act(() => vi.advanceTimersByTime(160));

    expect(root).toHaveAttribute("data-presentation-phase", "idle");
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("1");
    expect(actor("cat")).toHaveStyle({
      gridColumnStart: "3",
      gridRowStart: "2",
    });
  });

  it("locks stage selection during presentation and restores it after the timeline", () => {
    const onStageSelect = vi.fn();
    render(
      <GamePlay
        levels={MOVE_LEVELS}
        onStageSelect={onStageSelect}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    const stageSelect = screen.getByRole("button", {
      name: "ステージ選択へ戻る",
    });
    expect(stageSelect).toBeEnabled();
    fireEvent.click(stageSelect);
    expect(onStageSelect).toHaveBeenCalledOnce();
    onStageSelect.mockClear();

    fireEvent.click(directionButton("right"));
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "actorsMove",
    );
    expect(stageSelect).toBeDisabled();
    fireEvent.click(stageSelect);
    expect(onStageSelect).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(160));
    expect(stageSelect).toBeEnabled();
    fireEvent.click(stageSelect);
    expect(onStageSelect).toHaveBeenCalledOnce();
  });

  it("ends an enemy-stayed turn at 160ms and supports Undo and Restart", () => {
    render(
      <GamePlay
        levels={WAIT_LEVELS}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    fireEvent.click(directionButton("right"));
    act(() => vi.advanceTimersByTime(159));
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-input-locked",
      "true",
    );
    act(() => vi.advanceTimersByTime(1));

    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "idle",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "ネズミは待機しました",
    );
    expect(actor("mouse")).toHaveStyle({
      gridColumnStart: "3",
      gridRowStart: "3",
    });

    fireEvent.click(screen.getByRole("button", { name: "1手戻す" }));
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    expect(screen.getByRole("status")).toHaveTextContent("1手戻しました");
    expect(actor("cat")).toHaveStyle({
      gridColumnStart: "2",
      gridRowStart: "2",
    });

    fireEvent.click(directionButton("right"));
    act(() => vi.advanceTimersByTime(160));
    fireEvent.click(
      screen.getByRole("button", { name: "最初からやり直す" }),
    );
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    expect(screen.getByRole("status")).toHaveTextContent(
      "最初からやり直しました",
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it("reports invalid input without locking or consuming a turn", () => {
    render(
      <GamePlay
        levels={MOVE_LEVELS}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    fireEvent.click(directionButton("up"));

    const root = screen.getByTestId("game-play");
    expect(root).toHaveAttribute("data-presentation-phase", "blocked");
    expect(
      root.querySelector("[data-cat-hood-decor='true']"),
    ).not.toBeInTheDocument();
    expect(root).toHaveAttribute("data-input-locked", "false");
    expect(screen.getByRole("status")).toHaveTextContent(
      "猫はそこには進めません。ネズミは動きません。",
    );
    expect(screen.getByText("そこには進めません")).toBeInTheDocument();
    expect(
      root.querySelector("[data-figma-node-id='88:7306']"),
    ).toHaveAttribute(
      "data-tone",
      "invalid",
    );
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    expect(directionButton("right")).toBeEnabled();
    expect(screen.getByTestId("board-blocked-feedback")).toHaveStyle({
      gridColumnStart: "2",
      gridRowStart: "1",
    });
    expect(vi.getTimerCount()).toBe(1);

    act(() => vi.advanceTimersByTime(160));
    expect(root).toHaveAttribute("data-presentation-phase", "idle");
    expect(screen.queryByTestId("board-blocked-feedback")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "猫を動かしてください。ネズミは猫の有効な移動と同時に逃げます。",
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels blocked feedback before Undo restores the previous turn", () => {
    render(
      <GamePlay
        levels={WAIT_LEVELS}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    fireEvent.click(directionButton("right"));
    act(() => vi.advanceTimersByTime(160));
    expect(actor("cat")).toHaveStyle({
      gridColumnStart: "3",
      gridRowStart: "2",
    });

    fireEvent.click(directionButton("up"));
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "blocked",
    );
    expect(vi.getTimerCount()).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "1手戻す" }));
    expect(vi.getTimerCount()).toBe(0);
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    expect(actor("cat")).toHaveStyle({
      gridColumnStart: "2",
      gridRowStart: "2",
    });

    act(() => vi.advanceTimersByTime(160));
    expect(actor("cat")).toHaveStyle({
      gridColumnStart: "2",
      gridRowStart: "2",
    });
  });

  it("exposes the final capture boundary once at 400ms", () => {
    const onCaptured = vi.fn();
    const onHelp = vi.fn();
    const onStageCleared = vi.fn();
    render(
      <GamePlay
        levels={CAPTURE_LEVELS}
        onCaptured={onCaptured}
        onHelp={onHelp}
        onStageCleared={onStageCleared}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    const help = screen.getByRole("button", { name: "遊び方を開く" });
    expect(help).toBeEnabled();
    fireEvent.click(help);
    expect(onHelp).toHaveBeenCalledOnce();

    fireEvent.click(directionButton("right"));
    expect(onStageCleared).toHaveBeenCalledOnce();
    expect(onStageCleared.mock.calls[0]?.[0]).toMatchObject({
      game: { phase: "stageCleared", turnCount: 1 },
      presentation: { phase: "catMove", inputLocked: true },
    });
    expect(onCaptured).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(399));
    expect(onCaptured).not.toHaveBeenCalled();
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-input-locked",
      "true",
    );

    act(() => vi.advanceTimersByTime(1));
    expect(onCaptured).toHaveBeenCalledOnce();
    expect(onCaptured.mock.calls[0]?.[0]).toMatchObject({
      game: { phase: "stageCleared", turnCount: 1 },
      presentation: {
        phase: "captured",
        captureFrame: 4,
        inputLocked: false,
      },
    });
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "captured",
    );
    expect(
      screen
        .getByTestId("game-play")
        .querySelector("[data-cat-hood-decor='true']"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "猫がネズミを捕まえました。",
    );
    expect(
      screen.getByText("ネズミをつかまえました！"),
    ).toBeInTheDocument();
    expect(
      screen
        .getByTestId("game-play")
        .querySelector("[data-figma-node-id='88:7306']"),
    ).toHaveAttribute(
      "data-tone",
      "success",
    );
    expect(directionButton("right")).toBeDisabled();
    expect(help).toBeDisabled();
  });

  it("clears queued callbacks on unmount", () => {
    const onCaptured = vi.fn();
    const view = render(
      <GamePlay
        levels={CAPTURE_LEVELS}
        onCaptured={onCaptured}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    fireEvent.click(directionButton("right"));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);

    act(() => vi.advanceTimersByTime(500));
    expect(onCaptured).not.toHaveBeenCalled();
  });

  it("emits both capture boundaries in order without timers for reduced motion", () => {
    const boundaries: string[] = [];
    render(
      <GamePlay
        levels={CAPTURE_LEVELS}
        onCaptured={() => boundaries.push("animation-complete")}
        onStageCleared={() => boundaries.push("logical-clear")}
        reducedMotion
        stageIndex={0}
      />,
    );

    fireEvent.click(directionButton("right"));

    expect(boundaries).toEqual(["logical-clear", "animation-complete"]);
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "captured",
    );
    expect(screen.getByTestId("game-play")).toHaveAttribute(
      "data-input-locked",
      "false",
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels the old epoch and starts idle when the stage changes", () => {
    const view = render(
      <GamePlay
        levels={TWO_LEVELS}
        reducedMotion={false}
        stageIndex={0}
      />,
    );

    fireEvent.click(directionButton("right"));
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    view.rerender(
      <GamePlay
        levels={TWO_LEVELS}
        reducedMotion={false}
        stageIndex={1}
      />,
    );

    const root = screen.getByTestId("game-play");
    expect(root).toHaveAttribute("data-stage-index", "1");
    expect(root).toHaveAttribute("data-presentation-phase", "idle");
    expect(screen.getByRole("status")).toHaveTextContent(
      "ステージ 2 を開始しました。猫を動かしてください。",
    );
    expect(screen.getByText("手数").nextSibling).toHaveTextContent("0");
    expect(actor("cat")).toHaveStyle({
      gridColumnStart: "4",
      gridRowStart: "2",
    });
    expect(vi.getTimerCount()).toBe(0);

    act(() => vi.advanceTimersByTime(500));
    expect(root).toHaveAttribute("data-stage-index", "1");
    expect(actor("cat")).toHaveStyle({ gridColumnStart: "4" });
  });
});
