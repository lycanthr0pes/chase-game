import { describe, expect, it } from "vitest";
import type { ProgressV2 } from "../../lib/game/types";
import {
  createInitialProgress,
  encodeProgress,
  LEGACY_PROGRESS_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
} from "../../lib/storage/progress-codec";
import {
  cancelProgressReset,
  confirmProgressReset,
  consumeSaveFailureNotice,
  createLoadingProgressSession,
  createLocalStorageAdapter,
  initializeProgressSession,
  persistProgress,
  requestProgressReset,
  selectStage,
  type StorageLike,
} from "../../lib/storage/progress-storage";
import { TEST_LEVELS } from "./fixtures";

const STAGE_ONE_OPTIMAL = TEST_LEVELS[0]!.optimalMoves;
const COMPLETED_STAGE_ONE: ProgressV2 = {
  version: 2,
  highestUnlocked: 2,
  completed: ["stage-01"],
  bestMovesByStage: { "stage-01": STAGE_ONE_OPTIMAL + 1 },
};

class FakeStorage implements StorageLike {
  readonly values = new Map<string, string>();
  reads = 0;
  writes = 0;
  readError: unknown;
  writeError: unknown;

  getItem(key: string): string | null {
    this.reads += 1;
    if (this.readError) {
      throw this.readError;
    }
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.writes += 1;
    if (this.writeError) {
      throw this.writeError;
    }
    this.values.set(key, value);
  }
}

describe("progress storage session", () => {
  it("round-trips progress through the browser localStorage key", () => {
    window.localStorage.clear();
    const adapter = createLocalStorageAdapter(window.localStorage);

    adapter.write(COMPLETED_STAGE_ONE);

    expect(adapter.read()).toBe(encodeProgress(COMPLETED_STAGE_ONE));
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(COMPLETED_STAGE_ONE),
    );
    window.localStorage.clear();
  });

  it("starts in a neutral loading state without reading storage", () => {
    expect(createLoadingProgressSession()).toEqual({
      progressStatus: "loading",
      progress: createInitialProgress(),
      isFirstVisit: true,
      selectedStageIndex: null,
      resetConfirmationOpen: false,
      saveFailureNoticePending: false,
      saveFailureNoticeShown: false,
    });
  });

  it("creates and persists initial progress on first use", () => {
    const storage = new FakeStorage();
    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session.progressStatus).toBe("ready");
    expect(session.isFirstVisit).toBe(true);
    expect(session.progress).toEqual(createInitialProgress());
    expect(storage.reads).toBe(1);
    expect(storage.writes).toBe(1);
    expect(storage.values.get(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(createInitialProgress()),
    );
  });

  it("ignores and retains the legacy v1 key while initializing fresh v2 progress", () => {
    const storage = new FakeStorage();
    const legacyRaw = JSON.stringify({
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": STAGE_ONE_OPTIMAL },
    });
    storage.values.set(LEGACY_PROGRESS_STORAGE_KEY, legacyRaw);

    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session).toMatchObject({
      progressStatus: "ready",
      progress: createInitialProgress(),
      isFirstVisit: true,
    });
    expect(storage.values.get(LEGACY_PROGRESS_STORAGE_KEY)).toBe(legacyRaw);
    expect(storage.values.get(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(createInitialProgress()),
    );
  });

  it("prefers a valid v2 record while leaving a coexisting legacy v1 record untouched", () => {
    const storage = new FakeStorage();
    const legacyRaw = JSON.stringify({
      version: 1,
      highestUnlocked: 2,
      completed: ["stage-01"],
      bestMovesByStage: { "stage-01": STAGE_ONE_OPTIMAL },
    });
    storage.values.set(LEGACY_PROGRESS_STORAGE_KEY, legacyRaw);
    storage.values.set(PROGRESS_STORAGE_KEY, encodeProgress(COMPLETED_STAGE_ONE));

    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session).toMatchObject({
      progressStatus: "ready",
      progress: COMPLETED_STAGE_ONE,
      isFirstVisit: false,
    });
    expect(storage.values.get(LEGACY_PROGRESS_STORAGE_KEY)).toBe(legacyRaw);
    expect(storage.values.get(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(COMPLETED_STAGE_ONE),
    );
    expect(storage.writes).toBe(0);
  });

  it("repairs a legacy v1 payload accidentally stored under the v2 key", () => {
    const storage = new FakeStorage();
    storage.values.set(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        highestUnlocked: 2,
        completed: ["stage-01"],
        bestMovesByStage: { "stage-01": STAGE_ONE_OPTIMAL },
      }),
    );

    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session).toMatchObject({
      progressStatus: "ready",
      progress: createInitialProgress(),
      isFirstVisit: true,
    });
    expect(storage.values.get(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(createInitialProgress()),
    );
    expect(storage.writes).toBe(1);
  });

  it("restores a valid returning visit without rewriting it", () => {
    const storage = new FakeStorage();
    storage.values.set(PROGRESS_STORAGE_KEY, encodeProgress(COMPLETED_STAGE_ONE));

    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session).toMatchObject({
      progressStatus: "ready",
      progress: COMPLETED_STAGE_ONE,
      isFirstVisit: false,
    });
    expect(storage.writes).toBe(0);
  });

  it("replaces invalid storage atomically with the full default", () => {
    const storage = new FakeStorage();
    storage.values.set(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        highestUnlocked: 2,
        completed: ["stage-01"],
        bestMovesByStage: {},
      }),
    );

    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session).toMatchObject({
      progressStatus: "ready",
      progress: createInitialProgress(),
      isFirstVisit: true,
    });
    expect(storage.values.get(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(createInitialProgress()),
    );
  });

  it("uses memory-only progress and queues one notice after a read exception", () => {
    const storage = new FakeStorage();
    storage.readError = new DOMException("Storage denied", "SecurityError");

    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session).toMatchObject({
      progressStatus: "memoryOnly",
      progress: createInitialProgress(),
      saveFailureNoticePending: true,
      saveFailureNoticeShown: false,
    });
    expect(storage.writes).toBe(0);
  });

  it("uses memory-only progress when initial or repaired data cannot be written", () => {
    const storage = new FakeStorage();
    storage.values.set(PROGRESS_STORAGE_KEY, "invalid JSON");
    storage.writeError = new DOMException("Quota exceeded", "QuotaExceededError");

    const session = initializeProgressSession(
      createLocalStorageAdapter(storage),
      TEST_LEVELS,
    );

    expect(session).toMatchObject({
      progressStatus: "memoryOnly",
      progress: createInitialProgress(),
      saveFailureNoticePending: true,
    });
  });

  it("persists completed progress and retains it in memory if writing fails", () => {
    const storage = new FakeStorage();
    const adapter = createLocalStorageAdapter(storage);
    const ready = initializeProgressSession(adapter, TEST_LEVELS);
    const saved = persistProgress(ready, COMPLETED_STAGE_ONE, adapter);

    expect(saved.progressStatus).toBe("ready");
    expect(storage.values.get(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(COMPLETED_STAGE_ONE),
    );

    const improved: ProgressV2 = {
      ...COMPLETED_STAGE_ONE,
      bestMovesByStage: { "stage-01": STAGE_ONE_OPTIMAL },
    };
    storage.writeError = new DOMException("Quota exceeded", "QuotaExceededError");
    const memoryOnly = persistProgress(saved, improved, adapter);

    expect(memoryOnly.progressStatus).toBe("memoryOnly");
    expect(memoryOnly.progress).toBe(improved);
    expect(memoryOnly.saveFailureNoticePending).toBe(true);
  });

  it("emits the save-failure notice only once per session", () => {
    const storage = new FakeStorage();
    const adapter = createLocalStorageAdapter(storage);
    let session = initializeProgressSession(adapter, TEST_LEVELS);
    storage.writeError = new Error("unavailable");
    session = persistProgress(session, COMPLETED_STAGE_ONE, adapter);

    const firstNotice = consumeSaveFailureNotice(session);
    expect(firstNotice.shouldNotify).toBe(true);
    expect(firstNotice.session.saveFailureNoticeShown).toBe(true);

    const writesBefore = storage.writes;
    session = persistProgress(
      firstNotice.session,
      {
        ...COMPLETED_STAGE_ONE,
        bestMovesByStage: { "stage-01": STAGE_ONE_OPTIMAL },
      },
      adapter,
    );
    const secondNotice = consumeSaveFailureNotice(session);

    expect(secondNotice.shouldNotify).toBe(false);
    expect(storage.writes).toBe(writesBefore);
  });

  it("requires initialization before persistence or confirmed reset", () => {
    const adapter = createLocalStorageAdapter(new FakeStorage());
    const loading = createLoadingProgressSession();

    expect(() => persistProgress(loading, COMPLETED_STAGE_ONE, adapter)).toThrow(
      "before storage initialization",
    );
    expect(() => confirmProgressReset(loading, adapter)).toThrow(
      "before storage initialization",
    );
  });

  it("supports requesting and cancelling reset without changing progress", () => {
    const storage = new FakeStorage();
    const adapter = createLocalStorageAdapter(storage);
    const ready = persistProgress(
      initializeProgressSession(adapter, TEST_LEVELS),
      COMPLETED_STAGE_ONE,
      adapter,
    );
    const selected = selectStage(ready, 0);
    const requested = requestProgressReset(selected);

    expect(requested.resetConfirmationOpen).toBe(true);
    const cancelled = cancelProgressReset(requested);
    expect(cancelled.resetConfirmationOpen).toBe(false);
    expect(cancelled.progress).toBe(COMPLETED_STAGE_ONE);
    expect(cancelled.selectedStageIndex).toBe(0);
  });

  it("confirms reset by restoring runtime, selection, entry state, and storage", () => {
    const storage = new FakeStorage();
    const adapter = createLocalStorageAdapter(storage);
    const ready = selectStage(
      persistProgress(
        initializeProgressSession(adapter, TEST_LEVELS),
        COMPLETED_STAGE_ONE,
        adapter,
      ),
      0,
    );

    const reset = confirmProgressReset(requestProgressReset(ready), adapter);

    expect(reset).toMatchObject({
      progressStatus: "ready",
      progress: createInitialProgress(),
      isFirstVisit: true,
      selectedStageIndex: null,
      resetConfirmationOpen: false,
    });
    expect(storage.values.get(PROGRESS_STORAGE_KEY)).toBe(
      encodeProgress(createInitialProgress()),
    );
  });

  it("keeps the reset default in memory if reset persistence fails", () => {
    const storage = new FakeStorage();
    const adapter = createLocalStorageAdapter(storage);
    const ready = persistProgress(
      initializeProgressSession(adapter, TEST_LEVELS),
      COMPLETED_STAGE_ONE,
      adapter,
    );
    storage.writeError = new DOMException("Quota exceeded", "QuotaExceededError");

    const reset = confirmProgressReset(requestProgressReset(ready), adapter);

    expect(reset).toMatchObject({
      progressStatus: "memoryOnly",
      progress: createInitialProgress(),
      selectedStageIndex: null,
      saveFailureNoticePending: true,
    });
  });
});
