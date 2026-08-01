"use client";

import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";

import {
  HelpDialog,
  ProgressResetDialog,
  StageClearDialog,
  type DialogLayout,
} from "@/components/game/dialog";
import { LiveRegion, PixelHeading } from "@/components/game/a11y";
import { GamePlay, type PlaySession } from "@/components/game/play";
import { useResponsiveGameLayout } from "@/components/game/responsive";
import {
  Button,
  PixelChaseIllustration,
  StageCard,
  StatusBanner,
  type StageProgress,
} from "@/components/game/ui";
import {
  LEVELS,
  completeStage,
  enterGameCleared,
  type GameState,
} from "@/lib/game";
import {
  confirmProgressReset,
  consumeSaveFailureNotice,
  createLocalStorageAdapter,
  initializeProgressSession,
  persistProgress,
  type ProgressStorageAdapter,
} from "@/lib/storage";

import styles from "./game-app.module.css";
import {
  createInitialGameAppState,
  gameAppReducer,
  type GameAppAction,
  type GameAppState,
} from "./game-screen-state";

export interface StageCompletionResult {
  moves: number;
  bestMoves: number;
  isNewBest: boolean;
}

type StageCompletionHandler = (
  clearedState: GameState,
) => StageCompletionResult;

interface ScreenProps {
  dispatch: Dispatch<GameAppAction>;
  state: GameAppState;
  onConfirmProgressReset?: () => void;
  onStageCleared?: StageCompletionHandler;
}

const SAVE_FAILURE_MESSAGE = "保存できません。続けて遊べます";

interface PanelProps {
  children: ReactNode;
  wide?: boolean;
  className?: string;
}

function Panel({ children, wide = false, className }: PanelProps) {
  const classes = [styles.panel, wide ? styles.widePanel : null, className]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>{children}</div>
  );
}

function useScreenVisualContract() {
  // Non-play screens keep the canonical 9x9-derived heading scale. Because
  // they render no board, a short phone landscape may safely retain scale 1
  // even when that virtual board would not fit (for example 734x343).
  const layout = useResponsiveGameLayout({ allowScaleOneOverflow: true });
  const dialogLayout: DialogLayout =
    layout.mode === "mobile" || layout.mode === "compact"
      ? "mobile"
      : "desktop";

  return {
    dialogLayout,
    headingScale: layout.pixelScale,
    isMobile: layout.mode === "mobile",
  };
}

function WelcomeScreen({
  dispatch,
  loading,
}: Pick<ScreenProps, "dispatch"> & { loading: boolean }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const { dialogLayout, headingScale } = useScreenVisualContract();

  return (
    <section
      className={styles.screen}
      data-screen={loading ? "loading" : "title"}
    >
      <Panel className={styles.titlePanel}>
        <PixelHeading
          className={`${styles.pixelHeading} ${styles.titlePixelHeading}`}
          heading="title"
          level={1}
          scale={headingScale}
        />
        <div className={styles.copy}>
          <p>猫を動かすと、ネズミも1マス逃げる。</p>
          <p>壁と行き止まりを使って、つかまえよう！</p>
        </div>
        {loading ? (
          <>
            <StatusBanner message="進捗を読み込み中…" tone="neutral" />
            <p className={styles.copy}>
              保存された進捗を確認しています。しばらくお待ちください。
            </p>
          </>
        ) : (
          <>
            <PixelChaseIllustration scale={headingScale} />
            <div className={`${styles.actions} ${styles.titleActions}`}>
              <Button
                onClick={() =>
                  dispatch({ type: "startStage", stageIndex: 0 })
                }
              >
                ゲームを始める
              </Button>
              <Button
                onClick={() => setHelpOpen(true)}
                variant="secondary"
              >
                遊び方
              </Button>
            </div>
            <p className={styles.muted}>矢印キー / WASD / D-pad</p>
          </>
        )}
      </Panel>
      <HelpDialog
        layout={dialogLayout}
        onClose={() => setHelpOpen(false)}
        open={!loading && helpOpen}
      />
    </section>
  );
}

function StageGrid({ dispatch, state }: ScreenProps) {
  const completed = new Set(state.session.progress.completed);

  return (
    <div aria-label="ステージ一覧" className={styles.stageGrid} role="group">
      {LEVELS.map((level, stageIndex) => {
        const progress: StageProgress = completed.has(level.id)
          ? "completed"
          : stageIndex === state.session.progress.highestUnlocked - 1
            ? "current"
            : "locked";

        return (
          <StageCard
            bestMoves={state.session.progress.bestMovesByStage[level.id]}
            key={level.id}
            onSelect={() => dispatch({ type: "startStage", stageIndex })}
            progress={progress}
            stage={stageIndex + 1}
          />
        );
      })}
    </div>
  );
}

function StageSelectScreen({
  dispatch,
  onConfirmProgressReset,
  state,
}: ScreenProps) {
  const continueStageIndex = state.session.progress.highestUnlocked - 1;
  const completed = new Set(state.session.progress.completed);
  const allStagesCompleted = LEVELS.every((level) => completed.has(level.id));
  const { dialogLayout, headingScale, isMobile } = useScreenVisualContract();

  return (
    <section className={styles.screen} data-screen="stage-select">
      <Panel className={styles.stageSelectPanel} wide>
        <PixelHeading
          className={styles.pixelHeading}
          heading="stage-select"
          level={1}
          scale={headingScale}
        />
        <p className={`${styles.copy} ${styles.stageSelectCopy}`}>
          クリアしたステージは何度でも遊べます。自己ベストを更新しよう！
        </p>
        <StageGrid dispatch={dispatch} state={state} />
        <div className={styles.actions}>
          {allStagesCompleted ? null : (
            <Button
              onClick={() =>
                dispatch({ type: "startStage", stageIndex: continueStageIndex })
              }
              size={isMobile ? "compact" : "standard"}
              width="fill"
            >
              続きから
            </Button>
          )}
          <Button
            aria-expanded={state.session.resetConfirmationOpen}
            aria-haspopup="dialog"
            onClick={() => dispatch({ type: "requestProgressReset" })}
            size={isMobile ? "compact" : "standard"}
            variant="secondary"
            width="fill"
          >
            進捗をリセット
          </Button>
        </div>
        <p className={`${styles.muted} ${styles.stageSelectHint}`}>
          自己ベストはクリアしたステージに表示されます
        </p>
      </Panel>
      <ProgressResetDialog
        layout={dialogLayout}
        onCancel={() => dispatch({ type: "cancelProgressReset" })}
        onReset={onConfirmProgressReset ?? (() => undefined)}
        open={state.session.resetConfirmationOpen}
      />
    </section>
  );
}

function PlayScreen({
  dispatch,
  state,
  onStageCleared,
}: ScreenProps) {
  const stageIndex = state.session.selectedStageIndex ?? 0;
  const stageNumber = stageIndex + 1;
  const level = LEVELS[stageIndex] ?? LEVELS[0];
  const layout = useResponsiveGameLayout({
    rows: level.map.length,
    columns: level.map[0]?.length ?? 1,
  });
  const dialogLayout: DialogLayout =
    layout.mode === "mobile" || layout.mode === "compact"
      ? "mobile"
      : "desktop";
  const [dialogOpen, setDialogOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [result, setResult] = useState<StageCompletionResult | null>(null);
  const [runId, setRunId] = useState(0);
  const screenHeadingRef = useRef<HTMLHeadingElement>(null);
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const clearedGameStateRef = useRef<GameState | null>(null);
  const resultRef = useRef<StageCompletionResult | null>(null);

  const recordStageClear = useCallback(
    (playSession: PlaySession) => {
      const previousBest =
        state.session.progress.bestMovesByStage[level.id];
      const fallbackBest =
        previousBest === undefined
          ? playSession.game.turnCount
          : Math.min(previousBest, playSession.game.turnCount);
      const completion = onStageCleared?.(playSession.game) ?? {
        moves: playSession.game.turnCount,
        bestMoves: fallbackBest,
        isNewBest:
          previousBest === undefined ||
          playSession.game.turnCount < previousBest,
      };

      clearedGameStateRef.current = playSession.game;
      resultRef.current = completion;
      setResult(completion);
    }, [level.id, onStageCleared, state.session.progress.bestMovesByStage],
  );

  const showStageClearDialog = useCallback(() => {
    if (resultRef.current !== null) {
      setHelpOpen(false);
      setDialogOpen(true);
    }
  }, []);

  useEffect(() => {
    if (runId > 0) {
      screenHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [runId]);

  function clearResult(): void {
    clearedGameStateRef.current = null;
    resultRef.current = null;
    setResult(null);
    setDialogOpen(false);
    setHelpOpen(false);
  }

  function nextStage(): void {
    if (stageIndex === LEVELS.length - 1) {
      const clearedGameState = clearedGameStateRef.current;
      if (clearedGameState === null) {
        throw new Error("The final-stage clear state is unavailable.");
      }
      const gameClearedState = enterGameCleared(
        clearedGameState,
        state.session.progress,
      );
      clearResult();
      dispatch({ type: "showGameClear", gameState: gameClearedState });
      return;
    }
    clearResult();
    dispatch({ type: "startStage", stageIndex: stageIndex + 1 });
  }

  function replayStage(): void {
    clearResult();
    dispatch({ type: "clearSaveFailureNotice" });
    setRunId((value) => value + 1);
  }

  function showStageSelect(): void {
    clearResult();
    dispatch({ type: "showStageSelect" });
  }

  return (
    <section
      className={`${styles.screen} ${styles.playScreen}`}
      data-screen="play"
    >
      <h1
        className={styles.visuallyHidden}
        ref={screenHeadingRef}
        tabIndex={-1}
      >
        ステージ {stageNumber}
      </h1>
      <GamePlay
        arrangement={layout.arrangement}
        externalAnnouncement={
          state.saveFailureNoticeVisible ? SAVE_FAILURE_MESSAGE : undefined
        }
        hudLayout={layout.hudLayout}
        interactionDisabled={dialogOpen || helpOpen}
        helpButtonRef={helpButtonRef}
        key={`${stageIndex}:${runId}`}
        onCaptured={showStageClearDialog}
        onHelp={() => {
          if (!dialogOpen) {
            setHelpOpen(true);
          }
        }}
        onStageCleared={recordStageClear}
        responsiveMode={layout.mode}
        scale={layout.pixelScale}
        stageIndex={stageIndex}
        utilityLayout={layout.utilityLayout}
      />
      <HelpDialog
        layout={dialogLayout}
        onClose={() => setHelpOpen(false)}
        open={helpOpen && !dialogOpen}
        returnFocusRef={helpButtonRef}
      />
      <StageClearDialog
        bestMoves={result?.bestMoves ?? 0}
        isNewBest={result?.isNewBest ?? false}
        layout={dialogLayout}
        moves={result?.moves ?? 0}
        nextActionLabel={
          stageIndex === LEVELS.length - 1
            ? "ゲームクリアへ"
            : "次のステージ"
        }
        onNextStage={nextStage}
        onReplay={replayStage}
        onStageSelect={showStageSelect}
        open={dialogOpen && result !== null}
      />
    </section>
  );
}

function GameClearScreen({ dispatch, state }: ScreenProps) {
  const { headingScale, isMobile } = useScreenVisualContract();

  return (
    <section className={styles.screen} data-screen="game-clear">
      <Panel className={styles.gameClearPanel} wide>
        <PixelHeading
          className={styles.pixelHeading}
          heading="game-clear"
          level={1}
          scale={headingScale}
        />
        <p className={`${styles.copy} ${styles.desktopOnly}`}>
          全10ステージ クリア！
          猫とネズミの追いかけっこを遊んでくれてありがとう。
        </p>
        <p className={`${styles.copy} ${styles.mobileOnly}`}>
          全10ステージ クリア！{" "}
          <br />
          遊んでくれてありがとう。
        </p>
        <StatusBanner
          announce={false}
          className={styles.desktopOnly}
          message="全10ステージをクリア！"
          tone="success"
        />
        <StageGrid dispatch={dispatch} state={state} />
        <div className={`${styles.actions} ${styles.gameClearActions}`}>
          <Button
            onClick={() => dispatch({ type: "startStage", stageIndex: 0 })}
            size={isMobile ? "compact" : "standard"}
            width="fill"
          >
            ステージ1から遊ぶ
          </Button>
          <Button
            onClick={() => dispatch({ type: "showStageSelect" })}
            size={isMobile ? "compact" : "standard"}
            variant="secondary"
            width="fill"
          >
            ステージ選択へ戻る
          </Button>
        </div>
        <p className={`${styles.muted} ${styles.desktopOnly}`}>
          好きなステージを選んで、自己ベストを更新できます
        </p>
      </Panel>
      <LiveRegion
        deferInitialAnnouncement
        message="猫がネズミを捕まえ、全10ステージをクリアしました。"
      />
    </section>
  );
}

export function GameScreen({
  dispatch,
  state,
  onConfirmProgressReset,
  onStageCleared,
}: ScreenProps) {
  switch (state.screen) {
    case "loading":
      return <WelcomeScreen dispatch={dispatch} loading />;
    case "title":
      return <WelcomeScreen dispatch={dispatch} loading={false} />;
    case "stageSelect":
      return (
        <StageSelectScreen
          dispatch={dispatch}
          onConfirmProgressReset={onConfirmProgressReset}
          state={state}
        />
      );
    case "play":
      return (
        <PlayScreen
          dispatch={dispatch}
          onStageCleared={onStageCleared}
          state={state}
        />
      );
    case "gameClear":
      return <GameClearScreen dispatch={dispatch} state={state} />;
  }
}

export function GameApp() {
  const initialized = useRef(false);
  const mainRef = useRef<HTMLElement>(null);
  const storageAdapterRef = useRef<ProgressStorageAdapter | null>(null);
  const [state, dispatch] = useReducer(
    gameAppReducer,
    undefined,
    createInitialGameAppState,
  );

  const handleStageCleared = useCallback(
    (clearedState: GameState): StageCompletionResult => {
      const adapter = storageAdapterRef.current;
      if (adapter === null) {
        throw new Error("Progress storage is not initialized.");
      }

      const level = LEVELS[clearedState.stageIndex];
      if (level === undefined) {
        throw new RangeError("Cleared stage is outside the level registry.");
      }
      const previousBest = state.session.progress.bestMovesByStage[level.id];
      const progress = completeStage(
        LEVELS,
        state.session.progress,
        clearedState,
      );
      const persisted = persistProgress(state.session, progress, adapter);
      const notice = consumeSaveFailureNotice(persisted);
      dispatch({
        type: "replaceSession",
        session: notice.session,
        showSaveFailureNotice: notice.shouldNotify,
      });

      const bestMoves = progress.bestMovesByStage[level.id];
      if (bestMoves === undefined) {
        throw new Error("Completed progress must contain a best move count.");
      }
      return {
        moves: clearedState.turnCount,
        bestMoves,
        isNewBest:
          previousBest === undefined || clearedState.turnCount < previousBest,
      };
    },
    [state.session],
  );

  const handleConfirmProgressReset = useCallback(() => {
    const adapter = storageAdapterRef.current;
    if (adapter === null) {
      throw new Error("Progress storage is not initialized.");
    }

    const resetSession = confirmProgressReset(state.session, adapter);
    const notice = consumeSaveFailureNotice(resetSession);
    dispatch({
      type: "progressResetConfirmed",
      session: notice.session,
      showSaveFailureNotice: notice.shouldNotify,
    });
  }, [state.session]);

  useEffect(() => {
    if (initialized.current) {
      return;
    }
    initialized.current = true;

    // Keep access lazy so browsers that throw while exposing localStorage are
    // handled by ProgressSession's existing memory-only fallback.
    const adapter = createLocalStorageAdapter({
      getItem: (key) => window.localStorage.getItem(key),
      setItem: (key, value) => window.localStorage.setItem(key, value),
    });
    storageAdapterRef.current = adapter;
    const initializedSession = initializeProgressSession(adapter, LEVELS);
    const notice = consumeSaveFailureNotice(initializedSession);
    dispatch({
      type: "sessionInitialized",
      session: notice.session,
      showSaveFailureNotice: notice.shouldNotify,
    });
  }, []);

  useEffect(() => {
    const heading = mainRef.current?.querySelector<HTMLElement>("h1");
    heading?.focus({ preventScroll: true });
  }, [state.screen, state.session.selectedStageIndex]);

  return (
    <main
      aria-label="猫とネズミのゲーム"
      data-testid="app-root"
      ref={mainRef}
    >
      {state.saveFailureNoticeVisible ? (
        <div
          aria-hidden={state.screen === "play" ? true : undefined}
          className={styles.saveFailureNotice}
          data-layer-priority="above-dialog"
          data-testid="save-failure-notice"
        >
          <StatusBanner
            announce={state.screen !== "play"}
            message={SAVE_FAILURE_MESSAGE}
            tone="invalid"
          />
        </div>
      ) : null}
      <GameScreen
        dispatch={dispatch}
        onConfirmProgressReset={handleConfirmProgressReset}
        onStageCleared={handleStageCleared}
        state={state}
      />
    </main>
  );
}
