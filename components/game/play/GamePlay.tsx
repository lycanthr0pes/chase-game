"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Ref,
} from "react";

import { LiveRegion } from "@/components/game/a11y";
import {
  DPad,
  HUD,
  StatusBanner,
  UtilityActions,
  type HUDLayout,
  type HUDPhase,
  type StatusTone,
} from "@/components/game/ui";
import {
  RESPONSIVE_LAYOUT_CONTRACT,
  type ResponsiveArrangement,
  type ResponsiveLayoutMode,
  type ResponsiveUtilityLayout,
} from "@/components/game/responsive";
import { LEVELS, type Direction, type LevelDefinition } from "@/lib/game";
import {
  PresentationTimelinePlayer,
  type PixelScale,
  type PresentationState,
} from "@/lib/visual";

import styles from "./GamePlay.module.css";
import { PlayBoard } from "./PlayBoard";
import {
  createPlaySession,
  getPlayInputGate,
  reducePlaySession,
  type PlaySession,
} from "./play-session";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

export interface GamePlayProps {
  stageIndex: number;
  bestMoves?: number;
  levels?: readonly LevelDefinition[];
  scale?: PixelScale;
  hudLayout?: HUDLayout;
  responsiveMode?: ResponsiveLayoutMode;
  arrangement?: ResponsiveArrangement;
  utilityLayout?: ResponsiveUtilityLayout;
  reducedMotion?: boolean;
  interactionDisabled?: boolean;
  externalAnnouncement?: string;
  onHelp?: () => void;
  onStageSelect?: () => void;
  onStageCleared?: (session: PlaySession) => void;
  onCaptured?: (session: PlaySession) => void;
  helpButtonRef?: Ref<HTMLButtonElement>;
  className?: string;
}

interface StatusView {
  message: string | null;
  tone: StatusTone;
}

function statusView(session: PlaySession): StatusView {
  switch (session.presentation.phase) {
    case "catMove":
      return { message: "猫が移動中です", tone: "neutral" };
    case "actorsMove":
      return { message: null, tone: "neutral" };
    case "capture":
    case "captured":
      return { message: "ネズミをつかまえました！", tone: "success" };
    case "blocked":
      return { message: "そこには進めません", tone: "invalid" };
    case "idle":
      switch (session.outcome) {
        case "enemyStayed":
          return {
            message: "ネズミは待機しました",
            tone: "neutral",
          };
        case "undo":
          return { message: "1手戻しました", tone: "neutral" };
        case "restart":
          return {
            message: "最初からやり直しました",
            tone: "neutral",
          };
        case "captured":
          return { message: "ネズミをつかまえました！", tone: "success" };
        case "ready":
        case "invalidMove":
        case "enemyMoved":
          return { message: null, tone: "neutral" };
      }
  }
}

function accessibleStatusMessage(session: PlaySession): string {
  switch (session.presentation.phase) {
    case "catMove":
      return "猫が移動中です。ネズミは待機しています。";
    case "actorsMove":
      return "猫とネズミが同時に移動しています。";
    case "capture":
    case "captured":
      return "猫がネズミを捕まえました。";
    case "blocked":
      return "猫はそこには進めません。ネズミは動きません。";
    case "idle":
      switch (session.outcome) {
        case "enemyStayed":
          return "ネズミは待機しました。猫を動かしてください。";
        case "undo":
          return "1手戻しました。猫とネズミの位置を戻しました。";
        case "restart":
          return "最初からやり直しました。猫とネズミを初期位置に戻しました。";
        case "captured":
          return "猫がネズミを捕まえました。";
        case "ready":
          return `ステージ ${session.game.stageIndex + 1} を開始しました。猫を動かしてください。ネズミは猫と同時に逃げます。`;
        case "invalidMove":
          return "猫を動かしてください。ネズミは猫の有効な移動と同時に逃げます。";
        case "enemyMoved":
          return "猫とネズミの移動が完了しました。猫を動かしてください。";
      }
  }
}

function hudPhase(session: PlaySession): HUDPhase {
  if (
    session.presentation.phase === "capture" ||
    session.presentation.phase === "captured"
  ) {
    return "cleared";
  }
  return session.presentation.phase === "actorsMove"
    ? "mouse-turn"
    : "cat-turn";
}

function captureNotificationKey(session: PlaySession): string {
  return [session.epoch, session.game.stageIndex, session.game.turnCount].join(
    ":",
  );
}

export function GamePlay({
  stageIndex,
  bestMoves,
  levels = LEVELS,
  scale = 1,
  hudLayout,
  responsiveMode = "desktop",
  arrangement,
  utilityLayout,
  reducedMotion,
  interactionDisabled = false,
  externalAnnouncement,
  onHelp,
  onStageSelect,
  onStageCleared,
  onCaptured,
  helpButtonRef,
  className,
}: GamePlayProps) {
  const layoutContract = RESPONSIVE_LAYOUT_CONTRACT[responsiveMode];
  const resolvedArrangement = arrangement ?? layoutContract.arrangement;
  const resolvedHudLayout = hudLayout ?? layoutContract.hudLayout;
  const resolvedUtilityLayout =
    utilityLayout ?? layoutContract.utilityLayout;
  const shouldReduceMotion = usePrefersReducedMotion(reducedMotion);
  const [session, setSession] = useState(() =>
    createPlaySession(levels, stageIndex),
  );
  const [announcementKey, advanceAnnouncement] = useReducer(
    (value: number) => value + 1,
    0,
  );
  const sessionRef = useRef(session);
  const timelinePlayerRef = useRef<PresentationTimelinePlayer | null>(null);
  const configurationRef = useRef({ levels, stageIndex });
  const captureNotifiedRef = useRef<string | null>(null);
  const onCapturedRef = useRef(onCaptured);
  const onStageClearedRef = useRef(onStageCleared);
  const gamePlayRef = useRef<HTMLDivElement>(null);
  const transientFocusRef = useRef<HTMLElement | null>(null);

  if (timelinePlayerRef.current === null) {
    timelinePlayerRef.current = new PresentationTimelinePlayer();
  }

  const commitSession = useCallback((next: PlaySession) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    onCapturedRef.current = onCaptured;
  }, [onCaptured]);

  useEffect(() => {
    onStageClearedRef.current = onStageCleared;
  }, [onStageCleared]);

  useEffect(() => {
    const previous = configurationRef.current;
    if (previous.levels === levels && previous.stageIndex === stageIndex) {
      return;
    }

    timelinePlayerRef.current?.cancel();
    const next = createPlaySession(
      levels,
      stageIndex,
      sessionRef.current.epoch + 1,
    );
    configurationRef.current = { levels, stageIndex };
    captureNotifiedRef.current = null;
    commitSession(next);
  }, [commitSession, levels, stageIndex]);

  useEffect(
    () => () => {
      timelinePlayerRef.current?.dispose();
    },
    [],
  );

  const applyPresentationFrame = useCallback(
    (presentation: PresentationState) => {
      const transition = reducePlaySession(levels, sessionRef.current, {
        type: "presentationFrame",
        presentation,
      });
      if (transition.status === "ignored") {
        return;
      }

      const next = transition.session;
      const messageChanged =
        accessibleStatusMessage(next) !==
        accessibleStatusMessage(sessionRef.current);
      commitSession(next);
      if (messageChanged) {
        advanceAnnouncement();
      }
      if (next.presentation.phase !== "captured") {
        return;
      }

      const notificationKey = captureNotificationKey(next);
      if (captureNotifiedRef.current === notificationKey) {
        return;
      }
      captureNotifiedRef.current = notificationKey;
      onCapturedRef.current?.(next);
    },
    [commitSession, levels],
  );

  const move = useCallback(
    (direction: Direction) => {
      if (interactionDisabled) {
        return;
      }

      const current = sessionRef.current;
      if (!getPlayInputGate(current).canMove) {
        return;
      }

      const transition = reducePlaySession(levels, current, {
        type: "move",
        direction,
        reducedMotion: shouldReduceMotion,
      });
      if (transition.status === "ignored") {
        return;
      }

      transientFocusRef.current = null;
      if (transition.timeline !== null) {
        const activeElement = document.activeElement;
        if (
          activeElement instanceof HTMLElement &&
          gamePlayRef.current?.contains(activeElement)
        ) {
          transientFocusRef.current = activeElement;
        }
      }

      commitSession(transition.session);
      advanceAnnouncement();
      if (transition.session.game.phase === "stageCleared") {
        onStageClearedRef.current?.(transition.session);
      }
      if (transition.timeline !== null) {
        timelinePlayerRef.current?.play(
          transition.timeline,
          applyPresentationFrame,
        );
      }
    }, [
      applyPresentationFrame,
      commitSession,
      interactionDisabled,
      levels,
      shouldReduceMotion,
    ],
  );

  const undo = useCallback(() => {
    if (interactionDisabled) {
      return;
    }

    const transition = reducePlaySession(levels, sessionRef.current, {
      type: "undo",
    });
    if (transition.status === "applied") {
      timelinePlayerRef.current?.cancel();
      commitSession(transition.session);
      advanceAnnouncement();
    }
  }, [commitSession, interactionDisabled, levels]);

  const restart = useCallback(() => {
    if (interactionDisabled) {
      return;
    }

    const transition = reducePlaySession(levels, sessionRef.current, {
      type: "restart",
    });
    if (transition.status !== "applied") {
      return;
    }

    timelinePlayerRef.current?.cancel();
    captureNotifiedRef.current = null;
    commitSession(transition.session);
    advanceAnnouncement();
  }, [commitSession, interactionDisabled, levels]);

  const gate = getPlayInputGate(session);
  const phase = hudPhase(session);
  const status = statusView(session);
  const sessionAnnouncement = accessibleStatusMessage(session);
  const announcement = externalAnnouncement
    ? `${externalAnnouncement}。${sessionAnnouncement}`
    : sessionAnnouncement;

  useEffect(() => {
    const focusTarget = transientFocusRef.current;
    if (focusTarget === null) {
      return;
    }
    if (session.game.phase !== "playing") {
      transientFocusRef.current = null;
      return;
    }
    if (gate.inputLocked || session.presentation.phase !== "idle") {
      return;
    }

    transientFocusRef.current = null;
    if (focusTarget.isConnected && !focusTarget.hasAttribute("disabled")) {
      focusTarget.focus({ preventScroll: true });
    }
  }, [gate.inputLocked, session.game.phase, session.presentation.phase]);

  const activeLevel = levels[session.game.stageIndex];
  if (activeLevel === undefined) {
    throw new RangeError(`Missing stage ${session.game.stageIndex + 1}.`);
  }
  const boardGeometry = `${activeLevel.map.length}x${activeLevel.map[0]?.length ?? 0}`;
  const allControlsDisabled =
    interactionDisabled ||
    gate.inputLocked ||
    session.game.phase !== "playing";

  const classes = className
    ? `${styles.gamePlay} ${className}`
    : styles.gamePlay;

  return (
    <>
      <div
        aria-busy={gate.inputLocked || undefined}
        className={classes}
        data-arrangement={resolvedArrangement}
        data-board-geometry={boardGeometry}
        data-input-locked={gate.inputLocked}
        data-layout-mode={responsiveMode}
        data-pixel-scale={scale}
        data-presentation-phase={session.presentation.phase}
        data-stage-index={session.game.stageIndex}
        data-utility-layout={resolvedUtilityLayout}
        data-testid="game-play"
        ref={gamePlayRef}
      >
        <div className={styles.boardSlot} data-layout-slot="board">
          <PlayBoard levels={levels} scale={scale} session={session} />
        </div>
        <div className={styles.hudSlot} data-layout-slot="hud">
          <HUD
            bestMoves={bestMoves}
            layout={resolvedHudLayout}
            moves={session.game.turnCount}
            phase={phase}
            stage={session.game.stageIndex + 1}
          />
        </div>
        <div className={styles.statusSlot} data-layout-slot="status">
          {status.message === null ? null : (
            <StatusBanner
              announce={false}
              message={status.message}
              tone={status.tone}
            />
          )}
        </div>
        <div className={styles.controlsSlot} data-layout-slot="controls">
          <DPad
            disabled={interactionDisabled || !gate.canMove}
            onMove={move}
          />
          <UtilityActions
            disabled={allControlsDisabled}
            helpDisabled={onHelp === undefined}
            helpButtonRef={helpButtonRef}
            layout={resolvedUtilityLayout}
            onHelp={onHelp ?? (() => undefined)}
            onRestart={restart}
            onStageSelect={onStageSelect}
            onUndo={undo}
            restartDisabled={!gate.canRestart}
            stageSelectDisabled={onStageSelect === undefined}
            undoDisabled={!gate.canUndo}
          />
        </div>
      </div>
      <LiveRegion
        announcementKey={announcementKey}
        deferInitialAnnouncement
        message={announcement}
      />
    </>
  );
}
