"use client";

import {
  useEffect,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from "react";

import { LEVELS } from "@/lib/game";
import {
  createLocalStorageAdapter,
  initializeProgressSession,
} from "@/lib/storage";

import styles from "./game-app.module.css";
import {
  createInitialGameAppState,
  gameAppReducer,
  type GameAppAction,
  type GameAppState,
} from "./game-screen-state";

interface ScreenProps {
  dispatch: Dispatch<GameAppAction>;
  state: GameAppState;
}

interface PanelProps {
  children: ReactNode;
  wide?: boolean;
}

function Panel({ children, wide = false }: PanelProps) {
  return (
    <div className={`${styles.panel} ${wide ? styles.widePanel : ""}`}>
      {children}
    </div>
  );
}

function LoadingScreen() {
  return (
    <section className={styles.screen} data-screen="loading">
      <Panel>
        <h1 className={styles.heading}>猫とネズミの おいかけっこ</h1>
        <p
          aria-atomic="true"
          aria-live="polite"
          className={styles.status}
          role="status"
        >
          進捗を読み込み中…
        </p>
        <p className={styles.copy}>
          保存された進捗を確認しています。しばらくお待ちください。
        </p>
      </Panel>
    </section>
  );
}

function TitleScreen({ dispatch }: Pick<ScreenProps, "dispatch">) {
  return (
    <section className={styles.screen} data-screen="title">
      <Panel>
        <h1 className={styles.heading}>猫とネズミの おいかけっこ</h1>
        <div className={styles.copy}>
          <p>猫を動かすと、ネズミも1マス逃げる。</p>
          <p>壁と行き止まりを使って、つかまえよう！</p>
        </div>
        <div className={styles.actions}>
          <button
            className={`${styles.button} ${styles.primaryButton}`}
            onClick={() => dispatch({ type: "startStage", stageIndex: 0 })}
            type="button"
          >
            ゲームを始める
          </button>
        </div>
        <p className={styles.muted}>矢印キー / WASD / D-pad</p>
      </Panel>
    </section>
  );
}

type StageProgress = "completed" | "current" | "locked";

interface StageButtonProps {
  bestMoves: number | undefined;
  onSelect: () => void;
  progress: StageProgress;
  stageNumber: number;
}

function StageButton({
  bestMoves,
  onSelect,
  progress,
  stageNumber,
}: StageButtonProps) {
  const isLocked = progress === "locked";
  const progressLabel =
    progress === "completed"
      ? "クリア済み"
      : progress === "current"
        ? "いまのステージ"
        : "ロック中";
  const accessibleName = [
    `ステージ${stageNumber}`,
    progressLabel,
    bestMoves === undefined ? null : `ベスト${bestMoves}手`,
  ]
    .filter(Boolean)
    .join("、");

  return (
    <button
      aria-current={progress === "current" ? "step" : undefined}
      aria-label={accessibleName}
      className={styles.stageButton}
      disabled={isLocked}
      onClick={onSelect}
      type="button"
    >
      <span className={styles.stageRow}>
        <span>ステージ</span>
        <span>{stageNumber}</span>
      </span>
      <span>{progressLabel}</span>
      {bestMoves === undefined ? null : <span>ベスト {bestMoves}手</span>}
    </button>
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
          <StageButton
            bestMoves={state.session.progress.bestMovesByStage[level.id]}
            key={level.id}
            onSelect={() => dispatch({ type: "startStage", stageIndex })}
            progress={progress}
            stageNumber={stageIndex + 1}
          />
        );
      })}
    </div>
  );
}

function StageSelectScreen({ dispatch, state }: ScreenProps) {
  const continueStageIndex = state.session.progress.highestUnlocked - 1;

  return (
    <section className={styles.screen} data-screen="stage-select">
      <Panel wide>
        <h1 className={styles.heading}>ステージをえらぶ</h1>
        <p className={styles.copy}>
          クリアしたステージは何度でも遊べます。自己ベストを更新しよう！
        </p>
        <StageGrid dispatch={dispatch} state={state} />
        <div className={styles.actions}>
          <button
            className={`${styles.button} ${styles.primaryButton}`}
            onClick={() =>
              dispatch({ type: "startStage", stageIndex: continueStageIndex })
            }
            type="button"
          >
            続きから
          </button>
          <button
            aria-expanded={state.session.resetConfirmationOpen}
            aria-haspopup="dialog"
            className={styles.button}
            onClick={() => dispatch({ type: "requestProgressReset" })}
            type="button"
          >
            進捗をリセット
          </button>
        </div>
        <p className={styles.muted}>
          自己ベストはクリアしたステージに表示されます
        </p>
      </Panel>
    </section>
  );
}

function PlayScreen({ state }: Pick<ScreenProps, "state">) {
  const stageNumber = (state.session.selectedStageIndex ?? 0) + 1;

  return (
    <section className={styles.screen} data-screen="play">
      <Panel>
        <h1 className={styles.visuallyHidden}>ステージ {stageNumber}</h1>
        <div aria-label="ゲーム情報" className={styles.playMetrics} role="group">
          <span>ステージ {stageNumber}</span>
          <span>手数 0</span>
          <span>猫の番</span>
        </div>
        <p
          aria-atomic="true"
          aria-live="polite"
          className={styles.status}
          role="status"
        >
          猫を動かしてください
        </p>
      </Panel>
    </section>
  );
}

function GameClearScreen({ dispatch, state }: ScreenProps) {
  return (
    <section className={styles.screen} data-screen="game-clear">
      <Panel wide>
        <h1 className={styles.heading}>ゲームクリア</h1>
        <p className={styles.copy}>
          全10ステージ クリア！ 遊んでくれてありがとう。
        </p>
        <p
          aria-atomic="true"
          aria-live="polite"
          className={`${styles.status} ${styles.successStatus}`}
          role="status"
        >
          全10ステージをクリア！
        </p>
        <StageGrid dispatch={dispatch} state={state} />
        <div className={styles.actions}>
          <button
            className={`${styles.button} ${styles.primaryButton}`}
            onClick={() => dispatch({ type: "startStage", stageIndex: 0 })}
            type="button"
          >
            ステージ1から遊ぶ
          </button>
          <button
            className={styles.button}
            onClick={() => dispatch({ type: "showStageSelect" })}
            type="button"
          >
            ステージ選択へ戻る
          </button>
        </div>
      </Panel>
    </section>
  );
}

export function GameScreen({ dispatch, state }: ScreenProps) {
  switch (state.screen) {
    case "loading":
      return <LoadingScreen />;
    case "title":
      return <TitleScreen dispatch={dispatch} />;
    case "stageSelect":
      return <StageSelectScreen dispatch={dispatch} state={state} />;
    case "play":
      return <PlayScreen state={state} />;
    case "gameClear":
      return <GameClearScreen dispatch={dispatch} state={state} />;
  }
}

export function GameApp() {
  const initialized = useRef(false);
  const [state, dispatch] = useReducer(
    gameAppReducer,
    undefined,
    createInitialGameAppState,
  );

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
    const session = initializeProgressSession(adapter, LEVELS);
    dispatch({ type: "sessionInitialized", session });
  }, []);

  return (
    <main aria-label="ゲーム初期化領域" data-testid="app-root">
      <GameScreen dispatch={dispatch} state={state} />
    </main>
  );
}
