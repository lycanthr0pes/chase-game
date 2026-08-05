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
import {
  GamePlay,
  usePrefersReducedMotion,
  type PlaySession,
} from "@/components/game/play";
import { useResponsiveGameLayout } from "@/components/game/responsive";
import {
  Button,
  CatHoodDecor,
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
  type CatHoodVariant,
  type PixelScale,
} from "@/lib/visual";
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
  type GameScreen as GameScreenName,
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
const SCREEN_TRANSITION_DURATION_MS = 240;
const SCREEN_TRANSITION_FALLBACK_MS = SCREEN_TRANSITION_DURATION_MS + 80;

type ScreenTransitionDirection = "none" | "forward" | "backward";
type ActiveScreenTransitionDirection = Exclude<
  ScreenTransitionDirection,
  "none"
>;

interface OutgoingScreenSnapshot {
  direction: ActiveScreenTransitionDirection;
  id: number;
  markup: string;
}

interface NavigationSnapshot {
  screen: GameScreenName;
  stageIndex: number | null;
}

const SCREEN_ORDER = {
  title: 0,
  stageSelect: 1,
  play: 2,
  gameClear: 3,
} as const satisfies Record<Exclude<GameScreenName, "loading">, number>;

function navigationSnapshot(state: GameAppState): NavigationSnapshot {
  return {
    screen: state.screen,
    stageIndex:
      state.screen === "play" ? state.session.selectedStageIndex : null,
  };
}

function navigationKey(snapshot: NavigationSnapshot): string {
  return snapshot.screen === "play"
    ? `play:${snapshot.stageIndex ?? 0}`
    : snapshot.screen;
}

function screenTransitionDirection(
  previous: NavigationSnapshot | null,
  current: NavigationSnapshot,
): ScreenTransitionDirection {
  if (
    previous === null ||
    previous.screen === "loading" ||
    current.screen === "loading"
  ) {
    return "none";
  }

  if (previous.screen === current.screen) {
    if (
      current.screen !== "play" ||
      previous.stageIndex === current.stageIndex
    ) {
      return "none";
    }

    return (current.stageIndex ?? 0) > (previous.stageIndex ?? 0)
      ? "forward"
      : "backward";
  }

  return SCREEN_ORDER[current.screen] > SCREEN_ORDER[previous.screen]
    ? "forward"
    : "backward";
}

function supportsScreenTransitionSnapshot(): boolean {
  return (
    typeof HTMLElement !== "undefined" &&
    typeof HTMLElement.prototype.getAnimations === "function"
  );
}

function createOutgoingScreenMarkup(
  incomingLayer: HTMLDivElement | null,
): string | null {
  const screen = incomingLayer?.firstElementChild;
  if (!(screen instanceof HTMLElement)) {
    return null;
  }

  const snapshot = screen.cloneNode(true) as HTMLElement;
  const snapshotElements: Element[] = [
    snapshot,
    ...Array.from(snapshot.querySelectorAll("*")),
  ];

  for (const element of snapshotElements) {
    for (const attribute of Array.from(element.attributes)) {
      if (
        attribute.name === "id" ||
        attribute.name === "role" ||
        attribute.name === "tabindex" ||
        attribute.name === "autofocus" ||
        attribute.name === "data-testid" ||
        attribute.name === "data-screen" ||
        attribute.name === "data-transition-direction" ||
        attribute.name === "data-transition-exit-direction" ||
        attribute.name === "data-transition-layer" ||
        attribute.name.startsWith("aria-")
      ) {
        element.removeAttribute(attribute.name);
      }
    }
  }

  return snapshot.outerHTML;
}

interface PanelProps {
  children: ReactNode;
  wide?: boolean;
  className?: string;
  catHoodScale?: PixelScale;
  catHoodVariant?: CatHoodVariant;
}

function Panel({
  children,
  wide = false,
  className,
  catHoodScale,
  catHoodVariant,
}: PanelProps) {
  const classes = [
    styles.panel,
    wide ? styles.widePanel : null,
    catHoodVariant === undefined ? null : styles.catHoodPanel,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      data-cat-hood-scale={catHoodVariant === undefined ? undefined : catHoodScale ?? 1}
      data-cat-hood-variant={catHoodVariant}
    >
      {catHoodVariant === undefined ? null : (
        <CatHoodDecor
          scale={catHoodScale ?? 1}
          variant={catHoodVariant}
        />
      )}
      {catHoodVariant === undefined ? (
        children
      ) : (
        <div className={styles.catHoodContent}>{children}</div>
      )}
    </div>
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
  const standardCatHoodScale: PixelScale =
    layout.pixelScale === 2 &&
    layout.viewport.width >= 920 &&
    layout.viewport.height >= 860
      ? 2
      : 1;
  const wideCatHoodScale: PixelScale =
    layout.pixelScale === 2 &&
    layout.viewport.width >= 1360 &&
    layout.viewport.height >= 880
      ? 2
      : 1;

  return {
    dialogLayout,
    headingScale: layout.pixelScale,
    isMobile: layout.mode === "mobile",
    standardCatHoodScale,
    wideCatHoodScale,
  };
}

function WelcomeScreen({
  dispatch,
  loading,
}: Pick<ScreenProps, "dispatch"> & { loading: boolean }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const { dialogLayout, headingScale, standardCatHoodScale } =
    useScreenVisualContract();

  return (
    <section
      className={styles.screen}
      data-screen={loading ? "loading" : "title"}
    >
      <Panel
        catHoodScale={standardCatHoodScale}
        catHoodVariant="standard"
        className={styles.titlePanel}
      >
        <PixelHeading
          className={`${styles.pixelHeading} ${styles.titlePixelHeading}`}
          heading="title"
          level={1}
          scale={headingScale}
        />
        <div className={styles.copy}>
          <p>猫を動かすと、ネズミも1マス逃げる。</p>
          <p>ループと分岐を読んで、つかまえよう！</p>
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
  const { dialogLayout, headingScale, isMobile, wideCatHoodScale } =
    useScreenVisualContract();

  return (
    <section className={styles.screen} data-screen="stage-select">
      <Panel
        catHoodScale={wideCatHoodScale}
        catHoodVariant="tall"
        className={styles.stageSelectPanel}
        wide
      >
        <PixelHeading
          className={styles.pixelHeading}
          heading="stage-select"
          level={1}
          scale={headingScale}
        />
        <p className={`${styles.copy} ${styles.stageSelectCopy}`}>
          クリアしたステージは何度でも
          <br className={styles.mobileCopyBreak} />
          遊べます。
          <br className={styles.mobileCopyBreak} />
          自己ベストを更新しよう！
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
        bestMoves={state.session.progress.bestMovesByStage[level.id]}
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
        onStageSelect={showStageSelect}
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
  const { headingScale, isMobile, wideCatHoodScale } =
    useScreenVisualContract();

  return (
    <section className={styles.screen} data-screen="game-clear">
      <Panel
        catHoodScale={wideCatHoodScale}
        catHoodVariant="tall"
        className={styles.gameClearPanel}
        wide
      >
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
  const incomingLayerRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const snapshotIdRef = useRef(0);
  const storageAdapterRef = useRef<ProgressStorageAdapter | null>(null);
  const [state, dispatch] = useReducer(
    gameAppReducer,
    undefined,
    createInitialGameAppState,
  );
  const [transitionDirection, setTransitionDirection] =
    useState<ScreenTransitionDirection>("none");
  const [outgoingSnapshot, setOutgoingSnapshot] =
    useState<OutgoingScreenSnapshot | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const navigation = navigationSnapshot(state);

  const transitioningDispatch = useCallback<Dispatch<GameAppAction>>(
    (action) => {
      if (transitionDirection !== "none") {
        return;
      }

      const nextState = gameAppReducer(state, action);
      const direction = screenTransitionDirection(
        navigationSnapshot(state),
        navigationSnapshot(nextState),
      );
      let activeDirection: ScreenTransitionDirection = "none";

      if (
        direction !== "none" &&
        !prefersReducedMotion &&
        supportsScreenTransitionSnapshot()
      ) {
        const markup = createOutgoingScreenMarkup(incomingLayerRef.current);
        if (markup === null) {
          setOutgoingSnapshot(null);
        } else {
          snapshotIdRef.current += 1;
          setOutgoingSnapshot({
            direction,
            id: snapshotIdRef.current,
            markup,
          });
          activeDirection = direction;
        }
      } else {
        setOutgoingSnapshot(null);
      }

      setTransitionDirection(activeDirection);
      dispatch(action);
    },
    [dispatch, prefersReducedMotion, state, transitionDirection],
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
    [dispatch, state.session],
  );

  const handleConfirmProgressReset = useCallback(() => {
    const adapter = storageAdapterRef.current;
    if (adapter === null) {
      throw new Error("Progress storage is not initialized.");
    }

    const resetSession = confirmProgressReset(state.session, adapter);
    const notice = consumeSaveFailureNotice(resetSession);
    transitioningDispatch({
      type: "progressResetConfirmed",
      session: notice.session,
      showSaveFailureNotice: notice.shouldNotify,
    });
  }, [state.session, transitioningDispatch]);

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
    const heading =
      incomingLayerRef.current?.querySelector<HTMLElement>("h1");
    heading?.focus({ preventScroll: true });
  }, [state.screen, state.session.selectedStageIndex]);

  useEffect(() => {
    if (outgoingSnapshot === null) {
      return;
    }

    const snapshotId = outgoingSnapshot.id;
    const timeoutId = window.setTimeout(() => {
      setOutgoingSnapshot((current) =>
        current?.id === snapshotId ? null : current,
      );
      if (snapshotIdRef.current === snapshotId) {
        setTransitionDirection("none");
      }
    }, SCREEN_TRANSITION_FALLBACK_MS);

    return () => window.clearTimeout(timeoutId);
  }, [outgoingSnapshot]);

  useEffect(() => {
    if (!prefersReducedMotion) {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      setOutgoingSnapshot(null);
      setTransitionDirection("none");
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [prefersReducedMotion]);

  const renderedOutgoingSnapshot = prefersReducedMotion
    ? null
    : outgoingSnapshot;
  const finishOutgoingSnapshot = (snapshotId: number): void => {
    setOutgoingSnapshot((current) =>
      current?.id === snapshotId ? null : current,
    );
  };

  return (
    <main
      aria-label="猫とネズミのゲーム"
      className={styles.appRoot}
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
      <div className={styles.screenTransitionStack}>
        <div
          className={styles.screenTransition}
          data-transition-active={
            transitionDirection === "none" ? undefined : true
          }
          data-transition-direction={transitionDirection}
          data-transition-layer="incoming"
          key={navigationKey(navigation)}
          onAnimationEnd={(event) => {
            if (event.currentTarget !== event.target) {
              return;
            }
            setTransitionDirection("none");
          }}
          ref={incomingLayerRef}
        >
          <GameScreen
            dispatch={transitioningDispatch}
            onConfirmProgressReset={handleConfirmProgressReset}
            onStageCleared={handleStageCleared}
            state={state}
          />
        </div>
        {renderedOutgoingSnapshot === null ? null : (
          <div
            aria-hidden="true"
            className={`${styles.screenTransition} ${styles.screenTransitionOutgoing}`}
            data-transition-exit-direction={renderedOutgoingSnapshot.direction}
            data-transition-layer="outgoing"
            // The markup is cloned from this application's own rendered screen.
            // Keeping it outside React avoids duplicating dialog and game effects.
            dangerouslySetInnerHTML={{
              __html: renderedOutgoingSnapshot.markup,
            }}
            inert
            key={renderedOutgoingSnapshot.id}
            onAnimationEnd={(event) => {
              if (event.currentTarget !== event.target) {
                return;
              }
              finishOutgoingSnapshot(renderedOutgoingSnapshot.id);
            }}
          />
        )}
      </div>
    </main>
  );
}
