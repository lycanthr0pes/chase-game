import type {
  LevelDefinition,
  ProgressStatus,
  ProgressV1,
} from "../game/types";
import {
  createInitialProgress,
  decodeProgress,
  encodeProgress,
  PROGRESS_STORAGE_KEY,
} from "./progress-codec";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ProgressStorageAdapter {
  read(): string | null;
  write(progress: ProgressV1): void;
}

export interface ProgressSession {
  progressStatus: ProgressStatus;
  progress: ProgressV1;
  isFirstVisit: boolean;
  selectedStageIndex: number | null;
  resetConfirmationOpen: boolean;
  saveFailureNoticePending: boolean;
  saveFailureNoticeShown: boolean;
}

export interface SaveFailureNoticeResult {
  session: ProgressSession;
  shouldNotify: boolean;
}

export function createLocalStorageAdapter(storage: StorageLike): ProgressStorageAdapter {
  return {
    read: () => storage.getItem(PROGRESS_STORAGE_KEY),
    write: (progress) => {
      storage.setItem(PROGRESS_STORAGE_KEY, encodeProgress(progress));
    },
  };
}

export function createLoadingProgressSession(): ProgressSession {
  return {
    progressStatus: "loading",
    progress: createInitialProgress(),
    isFirstVisit: true,
    selectedStageIndex: null,
    resetConfirmationOpen: false,
    saveFailureNoticePending: false,
    saveFailureNoticeShown: false,
  };
}

function markStorageFailure(session: ProgressSession): ProgressSession {
  const mayNotify =
    !session.saveFailureNoticePending && !session.saveFailureNoticeShown;

  return {
    ...session,
    progressStatus: "memoryOnly",
    saveFailureNoticePending:
      session.saveFailureNoticePending || mayNotify,
  };
}

export function initializeProgressSession(
  adapter: ProgressStorageAdapter,
  levels: readonly LevelDefinition[],
): ProgressSession {
  const loading = createLoadingProgressSession();
  let raw: string | null;

  try {
    raw = adapter.read();
  } catch {
    return markStorageFailure({
      ...loading,
      progressStatus: "memoryOnly",
    });
  }

  const decoded = decodeProgress(raw, levels);
  const initialized: ProgressSession = {
    ...loading,
    progressStatus: "ready",
    progress: decoded.progress,
    isFirstVisit: raw === null || decoded.recoveredFromInvalid,
  };

  // The initial value and repaired invalid values are persisted immediately.
  if (raw === null || decoded.recoveredFromInvalid) {
    try {
      adapter.write(decoded.progress);
    } catch {
      return markStorageFailure(initialized);
    }
  }

  return initialized;
}

export function selectStage(
  session: ProgressSession,
  stageIndex: number | null,
): ProgressSession {
  return {
    ...session,
    selectedStageIndex: stageIndex,
  };
}

export function persistProgress(
  session: ProgressSession,
  progress: ProgressV1,
  adapter: ProgressStorageAdapter,
): ProgressSession {
  const updated = {
    ...session,
    progress,
  };

  if (session.progressStatus === "memoryOnly") {
    return updated;
  }

  if (session.progressStatus === "loading") {
    throw new Error("Progress cannot be persisted before storage initialization.");
  }

  try {
    adapter.write(progress);
    return updated;
  } catch {
    return markStorageFailure(updated);
  }
}

export function requestProgressReset(session: ProgressSession): ProgressSession {
  return {
    ...session,
    resetConfirmationOpen: true,
  };
}

export function cancelProgressReset(session: ProgressSession): ProgressSession {
  return {
    ...session,
    resetConfirmationOpen: false,
  };
}

export function confirmProgressReset(
  session: ProgressSession,
  adapter: ProgressStorageAdapter,
): ProgressSession {
  const reset: ProgressSession = {
    ...session,
    progress: createInitialProgress(),
    isFirstVisit: true,
    selectedStageIndex: null,
    resetConfirmationOpen: false,
  };

  if (session.progressStatus === "memoryOnly") {
    return reset;
  }

  if (session.progressStatus === "loading") {
    throw new Error("Progress cannot be reset before storage initialization.");
  }

  try {
    adapter.write(reset.progress);
    return reset;
  } catch {
    return markStorageFailure(reset);
  }
}

export function consumeSaveFailureNotice(
  session: ProgressSession,
): SaveFailureNoticeResult {
  if (!session.saveFailureNoticePending) {
    return { session, shouldNotify: false };
  }

  return {
    session: {
      ...session,
      saveFailureNoticePending: false,
      saveFailureNoticeShown: true,
    },
    shouldNotify: true,
  };
}
