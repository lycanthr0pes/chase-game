import { readFile } from "node:fs/promises";
import path from "node:path";

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Button,
  CatHoodDecor,
  DPad,
  HUD,
  IconButton,
  KeyHint,
  StageCard,
  StatusBanner,
  UtilityActions,
  directionForKeyboardKey,
} from "@/components/game/ui";

afterEach(cleanup);

describe("CatHoodDecor", () => {
  it("wraps the host with one coherent Figma PNG and no decomposed rails", () => {
    const { container } = render(
      <CatHoodDecor scale={2} variant="result" />,
    );

    const decor = container.querySelector("[data-cat-hood-decor='true']");
    expect(decor).toHaveAttribute("aria-hidden", "true");
    expect(decor).toHaveAttribute("data-cat-hood-decor", "true");
    expect(decor).toHaveAttribute("data-scale", "2");
    expect(decor).toHaveAttribute("data-variant", "result");
    expect(decor).toHaveAttribute("data-figma-node-id", "311:17886");
    expect(decor).toHaveAttribute("data-nine-slice", "124 72 48 80");
    expect(decor).toHaveAttribute("data-outset", "124 72 48 80");
    expect(decor).toHaveStyle({
      "--cat-hood-image":
        'url("/assets/pixel/decorations/cat-hood-result.png")',
    });
    expect(container.children).toHaveLength(1);
    expect(decor?.childElementCount).toBe(0);
  });
});

describe("Button and IconButton", () => {
  it("uses product-default standard sizing, canonical PNG and callbacks", () => {
    const onClick = vi.fn();
    const { container } = render(
      <Button leadingIcon="right" onClick={onClick}>
        はじめる
      </Button>,
    );

    const button = screen.getByRole("button", { name: "はじめる" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("data-size", "standard");
    expect(button).toHaveAttribute("data-variant", "primary");
    expect(button).toHaveAttribute("data-figma-node-id", "61:3080");
    expect(container.querySelector("[data-icon='right']")).toHaveStyle({
      backgroundImage: 'url("/assets/pixel/icons/right.png")',
    });
    expect(container.querySelector("svg")).not.toBeInTheDocument();

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();

    button.focus();
    expect(document.activeElement).toBe(button);
  });

  it("uses native disabled and exact accessible names for utility icons", () => {
    const onClick = vi.fn();
    render(
      <>
        <IconButton disabled icon="undo" onClick={onClick} />
        <IconButton icon="restart" onClick={onClick} />
        <IconButton icon="help" onClick={onClick} />
        <IconButton icon="close" onClick={onClick} />
      </>,
    );

    const undo = screen.getByRole("button", { name: "1手戻す" });
    expect(undo).toBeDisabled();
    fireEvent.click(undo);
    expect(onClick).not.toHaveBeenCalled();

    expect(
      screen.getByRole("button", { name: "最初からやり直す" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "遊び方を開く" }),
    ).toBeEnabled();
    expect(screen.getByRole("button", { name: "閉じる" })).toBeEnabled();
  });
});

describe("DPad and keyboard mapping", () => {
  it("keeps focus order up, right, down, left and maps tap callbacks", () => {
    const onMove = vi.fn();
    render(<DPad keyboardEnabled={false} onMove={onMove} />);

    const group = screen.getByRole("group", { name: "方向操作" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "上へ移動",
      "右へ移動",
      "下へ移動",
      "左へ移動",
    ]);

    for (const button of buttons) {
      fireEvent.click(button);
    }
    expect(onMove.mock.calls.map(([direction]) => direction)).toEqual([
      "up",
      "right",
      "down",
      "left",
    ]);

    buttons[0].focus();
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("maps Arrow and WASD keys to the same callback", () => {
    const onMove = vi.fn();
    render(<DPad onMove={onMove} />);

    for (const key of [
      "ArrowUp",
      "ArrowRight",
      "ArrowDown",
      "ArrowLeft",
      "w",
      "D",
      "s",
      "A",
    ]) {
      fireEvent.keyDown(window, { key });
    }

    expect(onMove.mock.calls.map(([direction]) => direction)).toEqual([
      "up",
      "right",
      "down",
      "left",
      "up",
      "right",
      "down",
      "left",
    ]);
    expect(directionForKeyboardKey("x")).toBeUndefined();
  });

  it("blocks both tap and keyboard input while disabled", () => {
    const onMove = vi.fn();
    render(<DPad disabled onMove={onMove} />);

    const buttons = within(
      screen.getByRole("group", { name: "方向操作" }),
    ).getAllByRole("button");
    expect(buttons).toHaveLength(4);
    for (const button of buttons) {
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }
    const lockedArrow = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "ArrowUp",
    });
    window.dispatchEvent(lockedArrow);
    fireEvent.keyDown(window, { key: "w" });
    expect(lockedArrow.defaultPrevented).toBe(true);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("does not hijack text editing, modified shortcuts or repeated keys", () => {
    const onMove = vi.fn();
    render(
      <>
        <DPad onMove={onMove} />
        <input aria-label="入力欄" />
      </>,
    );

    const input = screen.getByRole("textbox", { name: "入力欄" });
    const editableKey = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "ArrowUp",
    });
    input.dispatchEvent(editableKey);
    const modifiedKey = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      key: "ArrowUp",
    });
    window.dispatchEvent(modifiedKey);
    const shiftModifiedKey = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "ArrowUp",
      shiftKey: true,
    });
    window.dispatchEvent(shiftModifiedKey);
    const repeatedKey = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "ArrowUp",
      repeat: true,
    });
    window.dispatchEvent(repeatedKey);

    expect(editableKey.defaultPrevented).toBe(false);
    expect(modifiedKey.defaultPrevented).toBe(false);
    expect(shiftModifiedKey.defaultPrevented).toBe(false);
    expect(repeatedKey.defaultPrevented).toBe(true);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("leaves directional keys available to an active modal dialog", () => {
    const onMove = vi.fn();
    render(
      <>
        <DPad disabled onMove={onMove} />
        <div aria-label="あそびかた" aria-modal="true" role="dialog">
          <button type="button">閉じる</button>
        </div>
      </>,
    );

    const closeButton = screen.getByRole("button", { name: "閉じる" });
    const dialogArrow = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "ArrowDown",
    });
    closeButton.dispatchEvent(dialogArrow);

    expect(dialogArrow.defaultPrevented).toBe(false);
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("game information components", () => {
  it("shows an unrecorded self best alongside the routine game metrics", () => {
    render(<HUD moves={0} phase="cat-turn" stage={1} />);

    const hud = screen.getByRole("group", { name: "ゲーム情報" });
    const metrics = hud.querySelectorAll("[data-metric]");
    expect(within(hud).queryByText("猫の番")).not.toBeInTheDocument();
    expect(within(hud).getByText("ステージ")).toBeInTheDocument();
    expect(within(hud).getByText("手数")).toBeInTheDocument();
    expect(within(hud).getByText("自己ベスト")).toBeInTheDocument();
    expect(within(hud).getByText("未記録")).toBeInTheDocument();
    expect(
      Array.from(metrics, (metric) => metric.getAttribute("data-metric")),
    ).toEqual(["stage", "moves", "best"]);
  });

  it("keeps self best visible during mouse movement without competing copy or a live region", () => {
    render(
      <HUD
        bestMoves={9}
        layout="stacked"
        moves={12}
        phase="mouse-turn"
        stage={4}
      />,
    );

    const hud = screen.getByRole("group", { name: "ゲーム情報" });
    expect(hud).toHaveAttribute("data-layout", "stacked");
    expect(hud).toHaveAttribute("data-phase", "mouse-turn");
    expect(within(hud).getByText("ステージ")).toBeInTheDocument();
    expect(within(hud).getByText("4")).toBeInTheDocument();
    expect(within(hud).getByText("手数")).toBeInTheDocument();
    expect(within(hud).getByText("12")).toBeInTheDocument();
    expect(within(hud).getByText("自己ベスト")).toBeInTheDocument();
    expect(within(hud).getByText("9 手")).toBeInTheDocument();
    expect(within(hud).queryByText("ネズミが移動中")).not.toBeInTheDocument();
    expect(hud).not.toHaveAttribute("aria-live");
  });

  it("keeps the HUD values visually stronger without synthetic font weight", async () => {
    const css = await readFile(
      path.join(process.cwd(), "components", "game", "ui", "GameUI.module.css"),
      "utf8",
    );

    expect(css).toMatch(/\.hudMetrics\s*\{[^}]*flex-direction: column;/);
    expect(css).toMatch(/\.hudStacked \.hudMetrics\s*\{[^}]*gap: var\(--space-sm\);/);
    expect(css).toMatch(/\.hudMetricValue\s*\{[^}]*font-weight: 400;/);
    expect(css).toMatch(/\.hudStacked \.hudMetricValue\s*\{[^}]*font-size: 24px;/);
    expect(css).toMatch(
      /\.hudHorizontal \.bestMetric\s*\{[^}]*width: 136px;[^}]*height: 48px;/,
    );
    expect(css).toMatch(
      /\.hudStacked \.bestMetric\s*\{[^}]*width: 128px;[^}]*height: 80px;/,
    );
    expect(css).toMatch(
      /\.hudBestIndicator\s*\{[^}]*background: var\(--color-success\);/,
    );
    expect(css).toMatch(/\.hudBestLabel\s*\{[^}]*font-size: 16px;/);
    expect(css).toMatch(/\.hudBestValue\s*\{[^}]*font-size: 20px;/);
    expect(css).toMatch(/\.hudStacked \.hudBestValue\s*\{[^}]*font-size: 24px;/);
    expect(css).toContain("font-synthesis: none;");
  });

  it("uses a polite atomic status with non-color tone patterns", () => {
    const { container, rerender } = render(
      <StatusBanner message="そこには進めません" tone="invalid" />,
    );

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveAttribute("aria-atomic", "true");
    expect(status).toHaveAttribute("data-tone", "invalid");
    expect(status).toHaveTextContent("そこには進めません");
    expect(container.querySelectorAll("[data-pattern-index]")).toHaveLength(2);

    rerender(<StatusBanner message="つかまえた！" tone="success" />);
    expect(container.querySelectorAll("[data-pattern-index]")).toHaveLength(3);
  });
});

describe("StageCard and utility actions", () => {
  it("exposes progression, current state and completed best moves", () => {
    const onSelect = vi.fn();
    render(
      <>
        <StageCard onSelect={onSelect} progress="locked" stage={3} />
        <StageCard onSelect={onSelect} progress="current" stage={2} />
        <StageCard
          bestMoves={7}
          onSelect={onSelect}
          progress="completed"
          stage={1}
        />
      </>,
    );

    const locked = screen.getByRole("button", {
      name: "ステージ3、ロック中",
    });
    const current = screen.getByRole("button", {
      name: "ステージ2、いまのステージ",
    });
    const completed = screen.getByRole("button", {
      name: "ステージ1、クリア済み、ベスト7手",
    });

    expect(locked).toBeDisabled();
    expect(current).toHaveAttribute("aria-current", "step");
    expect(completed).not.toHaveAttribute("aria-current");
    fireEvent.click(locked);
    fireEvent.click(current);
    fireEvent.click(completed);
    expect(onSelect.mock.calls.map(([stage]) => stage)).toEqual([2, 1]);
  });

  it("keeps utility focus order and independent disabled callbacks", () => {
    const onUndo = vi.fn();
    const onRestart = vi.fn();
    const onHelp = vi.fn();
    const onStageSelect = vi.fn();
    const view = render(
      <UtilityActions
        onHelp={onHelp}
        onRestart={onRestart}
        onStageSelect={onStageSelect}
        onUndo={onUndo}
        undoDisabled
      />,
    );

    let group = screen.getByRole("group", { name: "ゲーム操作" });
    expect(group).toHaveAttribute("data-layout", "horizontal");

    view.rerender(
      <UtilityActions
        layout="vertical"
        onHelp={onHelp}
        onRestart={onRestart}
        onStageSelect={onStageSelect}
        onUndo={onUndo}
        undoDisabled
      />,
    );

    group = screen.getByRole("group", { name: "ゲーム操作" });
    expect(group).toHaveAttribute("data-layout", "vertical");
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "1手戻す",
      "最初からやり直す",
      "遊び方を開く",
      "ステージ選択へ戻る",
    ]);
    for (const button of buttons) {
      fireEvent.click(button);
    }
    expect(onUndo).not.toHaveBeenCalled();
    expect(onRestart).toHaveBeenCalledOnce();
    expect(onHelp).toHaveBeenCalledOnce();
    expect(onStageSelect).toHaveBeenCalledOnce();

    view.rerender(
      <UtilityActions
        disabled
        onHelp={onHelp}
        onRestart={onRestart}
        onStageSelect={onStageSelect}
        onUndo={onUndo}
      />,
    );
    for (const button of within(
      screen.getByRole("group", { name: "ゲーム操作" }),
    ).getAllByRole("button")) {
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }
    expect(onUndo).not.toHaveBeenCalled();
    expect(onRestart).toHaveBeenCalledOnce();
    expect(onHelp).toHaveBeenCalledOnce();
    expect(onStageSelect).toHaveBeenCalledOnce();
  });
});

describe("KeyHint and exact control dimensions", () => {
  it("renders non-interactive Arrow/WASD hints from canonical assets", () => {
    const { container } = render(
      <>
        <KeyHint keyName="arrow-left" />
        <KeyHint keyName="W" state="active" />
      </>,
    );

    const arrow = screen.getByText("左矢印キー").closest("kbd");
    const letter = screen.getByText("Wキー").closest("kbd");
    expect(arrow).not.toBeNull();
    expect(letter).not.toBeNull();
    if (arrow === null || letter === null) {
      throw new Error("Key hints must wrap their accessible text in kbd.");
    }
    expect(arrow.tagName).toBe("KBD");
    expect(arrow).not.toHaveAttribute("tabindex");
    expect(letter).toHaveAttribute("data-state", "active");
    expect(container.querySelector("[data-icon='left']")).toHaveStyle({
      backgroundImage: 'url("/assets/pixel/icons/left.png")',
    });
    expect(container.querySelector("svg")).not.toBeInTheDocument();
  });

  it("declares the canonical 44px and 48px target sizes with hard states", async () => {
    const css = await readFile(
      path.join(
        process.cwd(),
        "components",
        "game",
        "ui",
        "GameUI.module.css",
      ),
      "utf8",
    );

    expect(css).toContain("width: var(--size-control-min);");
    expect(css).toContain("height: var(--size-control-min);");
    expect(css).toContain("width: 48px;");
    expect(css).toContain("height: 48px;");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("border-width: var(--stroke-focus);");
    expect(css).toContain(
      "outline: var(--stroke-focus) solid var(--color-focus);",
    );
    expect(css).toContain("outline-offset: 0;");
    expect(css).toContain("opacity: 1;");
  });
});
