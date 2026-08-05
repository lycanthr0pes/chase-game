import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  HelpDialog,
  ProgressResetDialog,
  StageClearDialog,
  type ModalStateHandler,
} from "@/components/game/dialog";

afterEach(cleanup);

function HelpHarness({ onModalState }: { onModalState?: ModalStateHandler }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        遊び方を開く
      </button>
      <button type="button">背景のボタン</button>
      <HelpDialog
        onClose={() => setOpen(false)}
        onModalState={onModalState}
        open={open}
      />
    </>
  );
}

function ResetHarness({
  onCancel,
  onModalState,
  onReset,
}: {
  onCancel: () => void;
  onModalState?: ModalStateHandler;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);

  function closeWith(callback: () => void): void {
    callback();
    setOpen(false);
  }

  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        進捗をリセット
      </button>
      <ProgressResetDialog
        layout="mobile"
        onCancel={() => closeWith(onCancel)}
        onModalState={onModalState}
        onReset={() => closeWith(onReset)}
        open={open}
      />
    </>
  );
}

describe("HelpDialog", () => {
  it("uses canonical modal semantics, initial focus and a cycling trap", () => {
    render(<HelpHarness />);

    const trigger = screen.getByRole("button", { name: "遊び方を開く" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "あそびかた" });
    const closeIcon = within(dialog).getByRole("button", { name: "閉じる" });

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("data-dialog-variant", "help");
    expect(dialog).toHaveAttribute("data-source-node-id", "97:7300");
    expect(
      dialog.querySelector("[data-cat-hood-decor='true']"),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "とじる" }),
    ).not.toBeInTheDocument();
    expect(document.activeElement).toBe(closeIcon);

    fireEvent.keyDown(closeIcon, { key: "Tab" });
    expect(document.activeElement).toBe(closeIcon);
    fireEvent.keyDown(closeIcon, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(closeIcon);

    screen.getByRole("button", { name: "背景のボタン" }).focus();
    expect(document.activeElement).toBe(closeIcon);
  });

  it("closes with Escape, restores origin focus and reports modal state", () => {
    const onModalState = vi.fn();
    render(<HelpHarness onModalState={onModalState} />);

    const trigger = screen.getByRole("button", { name: "遊び方を開く" });
    trigger.focus();
    fireEvent.click(trigger);
    expect(onModalState).toHaveBeenLastCalledWith(true);

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onModalState.mock.calls.map(([state]) => state)).toEqual([
      true,
      false,
    ]);
    expect(document.activeElement).toBe(trigger);
  });

  it("does not dismiss on Scrim click and blocks background pointer/key input", () => {
    const onBackgroundClick = vi.fn();
    const onBackgroundKeyDown = vi.fn();
    const onClose = vi.fn();
    render(
      <div onClick={onBackgroundClick} onKeyDown={onBackgroundKeyDown}>
        <HelpDialog onClose={onClose} open />
      </div>,
    );

    fireEvent.click(screen.getByTestId("modal-scrim"));
    const dialogArrow = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "ArrowUp",
    });
    screen.getByRole("button", { name: "閉じる" }).dispatchEvent(dialogArrow);

    expect(onClose).not.toHaveBeenCalled();
    expect(onBackgroundClick).not.toHaveBeenCalled();
    expect(onBackgroundKeyDown).not.toHaveBeenCalled();
    expect(dialogArrow.defaultPrevented).toBe(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("renders the canonical heading, copy and non-interactive key hints", () => {
    const { container } = render(<HelpDialog onClose={vi.fn()} open />);

    expect(
      screen.getByRole("heading", { name: "あそびかた", level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/猫を1マス動かすと/)).toBeInTheDocument();
    expect(
      screen.getByText(
        "ネズミは、移動後の猫から壁込み最短距離が最大になる隣のマスへ逃げます。同率なら上→右→下→左を選びます。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("記号: P＝猫 / E＝ネズミ / #＝壁 / O＝障害物 / .＝床"),
    ).toBeInTheDocument();
    expect(screen.getByText("上矢印キー").closest("kbd")).not.toHaveAttribute(
      "tabindex",
    );
    expect(screen.getByText("Wキー").closest("kbd")).not.toHaveAttribute(
      "tabindex",
    );
    expect(container.querySelector("svg")).not.toBeInTheDocument();
  });
});

describe("StageClearDialog", () => {
  it("focuses Next, traps three actions and blocks Escape dismissal", () => {
    const onNextStage = vi.fn();
    const onReplay = vi.fn();
    const onStageSelect = vi.fn();
    render(
      <StageClearDialog
        bestMoves={7}
        isNewBest
        moves={7}
        onNextStage={onNextStage}
        onReplay={onReplay}
        onStageSelect={onStageSelect}
        open
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "ステージクリア" });
    const next = within(dialog).getByRole("button", { name: "次のステージ" });
    const replay = within(dialog).getByRole("button", { name: "もう一度" });
    const stageSelect = within(dialog).getByRole("button", {
      name: "ステージ選択",
    });

    expect(
      dialog.querySelectorAll("[data-cat-hood-decor='true']"),
    ).toHaveLength(1);
    expect(
      dialog.querySelector("[data-cat-hood-decor='true']"),
    ).toHaveAttribute("data-scale", "2");
    expect(
      dialog.querySelector("[data-cat-hood-decor='true']"),
    ).toHaveAttribute("data-variant", "result");

    expect(document.activeElement).toBe(next);
    expect(
      within(dialog).getByRole("group", {
        name: "今回7手、自己ベスト7手、ベスト更新",
      }),
    ).not.toHaveAttribute("tabindex");

    fireEvent.keyDown(next, { key: "Tab" });
    expect(document.activeElement).toBe(replay);
    fireEvent.keyDown(replay, { key: "Tab" });
    expect(document.activeElement).toBe(stageSelect);
    fireEvent.keyDown(stageSelect, { key: "Tab" });
    expect(document.activeElement).toBe(next);
    fireEvent.keyDown(next, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(stageSelect);

    fireEvent.keyDown(stageSelect, { key: "Escape" });
    expect(screen.getByRole("dialog", { name: "ステージクリア" })).toBeInTheDocument();
    expect(onNextStage).not.toHaveBeenCalled();
    expect(onReplay).not.toHaveBeenCalled();
    expect(onStageSelect).not.toHaveBeenCalled();
  });

  it("routes only explicit destination callbacks", () => {
    const onNextStage = vi.fn();
    const onReplay = vi.fn();
    const onStageSelect = vi.fn();
    render(
      <StageClearDialog
        bestMoves={8}
        layout="mobile"
        moves={9}
        nextActionLabel="ゲームクリアへ"
        onNextStage={onNextStage}
        onReplay={onReplay}
        onStageSelect={onStageSelect}
        open
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "もう一度" }));
    expect(onReplay).toHaveBeenCalledOnce();
    expect(onNextStage).not.toHaveBeenCalled();
    expect(onStageSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toHaveAttribute(
      "data-dialog-layout",
      "mobile",
    );
    expect(
      screen.getByRole("button", { name: "ゲームクリアへ" }),
    ).toBeInTheDocument();
  });
});

describe("ProgressResetDialog", () => {
  it("uses Cancel first and the canonical Cancel, Reset, Close focus order", () => {
    render(
      <ResetHarness onCancel={vi.fn()} onReset={vi.fn()} />,
    );

    const trigger = screen.getByRole("button", { name: "進捗をリセット" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "進行をリセット？" });
    const cancel = within(dialog).getByRole("button", { name: "キャンセル" });
    const reset = within(dialog).getByRole("button", { name: "リセット" });
    const close = within(dialog).getByRole("button", { name: "閉じる" });

    expect(
      dialog.querySelector("[data-cat-hood-decor='true']"),
    ).not.toBeInTheDocument();

    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: "Tab" });
    expect(document.activeElement).toBe(reset);
    fireEvent.keyDown(reset, { key: "Tab" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: "Tab" });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(close);
  });

  it("treats Escape as Cancel, never Reset, and restores trigger focus", () => {
    const onCancel = vi.fn();
    const onReset = vi.fn();
    const onModalState = vi.fn();
    render(
      <ResetHarness
        onCancel={onCancel}
        onModalState={onModalState}
        onReset={onReset}
      />,
    );

    const trigger = screen.getByRole("button", { name: "進捗をリセット" });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });

    expect(onCancel).toHaveBeenCalledOnce();
    expect(onReset).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    expect(onModalState.mock.calls.map(([state]) => state)).toEqual([
      true,
      false,
    ]);
  });

  it("calls Reset only from the explicit destructive action", () => {
    const onCancel = vi.fn();
    const onReset = vi.fn();
    render(
      <ProgressResetDialog
        onCancel={onCancel}
        onReset={onReset}
        open
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "リセット" }));
    expect(onReset).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe("canonical Scrim asset", () => {
  it("uses the registered native 4px PNG as a repeated hard pixel tile", async () => {
    render(<HelpDialog onClose={vi.fn()} open />);

    expect(screen.getByTestId("modal-scrim")).toHaveStyle({
      backgroundImage: 'url("/assets/pixel/effects/scrim.png")',
    });
    expect(screen.getByTestId("modal-scrim")).toHaveAttribute(
      "data-figma-node-id",
      "40:2000",
    );

    const css = await readFile(
      path.join(
        process.cwd(),
        "components",
        "game",
        "dialog",
        "Dialog.module.css",
      ),
      "utf8",
    );
    expect(css).toContain("background-repeat: repeat;");
    expect(css).toContain("background-size: var(--space-xs) var(--space-xs);");
    expect(css).toContain("image-rendering: crisp-edges;");
    expect(css).toContain("image-rendering: pixelated;");
  });
});
