import {
  expect,
  test,
  type BrowserContext,
  type Page,
} from "@playwright/test";

const LCP_BUDGET_MS = 2_500;
const CLS_BUDGET = 0.1;
const INPUT_FEEDBACK_BUDGET_MS = 100;
const INPUT_CPU_THROTTLING_RATE = 4;
// Twenty samples make nearest-rank p95 discard one scheduler outlier instead
// of degenerating into a maximum-value assertion as it would with 12 samples.
const INPUT_SAMPLE_COUNT = 20;

interface ElementRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface GeometrySnapshot {
  board: ElementRect;
  dPad: ElementRect;
}

interface WebVitalsSnapshot {
  lcp: number | null;
  cls: number;
  lcpEntryCount: number;
  layoutShiftEntryCount: number;
  supportsLcp: boolean;
  supportsLayoutShift: boolean;
}

interface FeedbackSample {
  phase: string;
  inputToMutationMs: number;
  inputToNextRafMs: number;
  atMutation: GeometrySnapshot;
  atNextRaf: GeometrySnapshot;
}

interface FeedbackProbeState {
  done: boolean;
  error: string | null;
  result: FeedbackSample | null;
}

declare global {
  interface Window {
    __qa10Vitals?: WebVitalsSnapshot;
    __qa10VitalsObservers?: PerformanceObserver[];
    __qa10FeedbackProbe?: FeedbackProbeState;
  }
}

function percentile(samples: readonly number[], percentileValue: number): number {
  if (samples.length === 0) {
    throw new RangeError("Performance samples must not be empty.");
  }

  const ordered = [...samples].sort((left, right) => left - right);
  const index = Math.max(0, Math.ceil(ordered.length * percentileValue) - 1);
  const value = ordered[index];
  if (value === undefined) {
    throw new RangeError("The requested percentile has no sample.");
  }
  return value;
}

async function installWebVitalsObservers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const supportedTypes = new Set(PerformanceObserver.supportedEntryTypes);
    const metrics: WebVitalsSnapshot = {
      lcp: null,
      cls: 0,
      lcpEntryCount: 0,
      layoutShiftEntryCount: 0,
      supportsLcp: supportedTypes.has("largest-contentful-paint"),
      supportsLayoutShift: supportedTypes.has("layout-shift"),
    };
    const observers: PerformanceObserver[] = [];

    if (metrics.supportsLcp) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          metrics.lcp = entry.startTime;
          metrics.lcpEntryCount += 1;
        }
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
      observers.push(observer);
    }

    if (metrics.supportsLayoutShift) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & {
            hadRecentInput: boolean;
            value: number;
          };
          metrics.layoutShiftEntryCount += 1;
          if (!shift.hadRecentInput) {
            metrics.cls += shift.value;
          }
        }
      });
      observer.observe({ type: "layout-shift", buffered: true });
      observers.push(observer);
    }

    window.__qa10Vitals = metrics;
    window.__qa10VitalsObservers = observers;
  });
}

async function waitForLoadedPixels(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images, async (image) => {
        if (image.complete && image.naturalWidth > 0) {
          return;
        }
        try {
          await image.decode();
        } catch {
          // A failed image is asserted elsewhere; it must not hang performance sampling.
        }
      }),
    );
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
}

async function readVitals(page: Page): Promise<WebVitalsSnapshot> {
  return page.evaluate(() => {
    if (window.__qa10Vitals === undefined) {
      throw new Error("QA-10 web-vitals observers were not installed.");
    }
    return { ...window.__qa10Vitals };
  });
}

async function waitForStableVitals(page: Page): Promise<WebVitalsSnapshot> {
  let previousKey = "";
  let stableReadCount = 0;

  await expect
    .poll(
      async () => {
        const metrics = await readVitals(page);
        const key = `${metrics.lcp ?? "missing"}:${metrics.cls}:${metrics.layoutShiftEntryCount}`;
        stableReadCount = key === previousKey && metrics.lcp !== null ? stableReadCount + 1 : 0;
        previousKey = key;
        return stableReadCount;
      },
      {
        intervals: [50, 100, 150, 250],
        timeout: 5_000,
      },
    )
    .toBeGreaterThanOrEqual(2);

  return readVitals(page);
}

async function readGeometry(page: Page): Promise<GeometrySnapshot> {
  return page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[role="img"]');
    const dPad = document.querySelector<HTMLElement>(
      '[role="group"][aria-label="方向操作"]',
    );
    if (board === null || dPad === null) {
      throw new Error("The board and D-pad must be mounted before geometry sampling.");
    }

    const rect = (element: HTMLElement): ElementRect => {
      const bounds = element.getBoundingClientRect();
      return {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
      };
    };

    return { board: rect(board), dPad: rect(dPad) };
  });
}

async function armFeedbackProbe(page: Page): Promise<void> {
  await page.evaluate(() => {
    const probe: FeedbackProbeState = {
      done: false,
      error: null,
      result: null,
    };
    window.__qa10FeedbackProbe = probe;

    const geometry = (): GeometrySnapshot => {
      const board = document.querySelector<HTMLElement>('[role="img"]');
      const dPad = document.querySelector<HTMLElement>(
        '[role="group"][aria-label="方向操作"]',
      );
      if (board === null || dPad === null) {
        throw new Error("The board and D-pad are unavailable during feedback sampling.");
      }
      const rect = (element: HTMLElement): ElementRect => {
        const bounds = element.getBoundingClientRect();
        return {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
        };
      };
      return { board: rect(board), dPad: rect(dPad) };
    };

    const play = document.querySelector<HTMLElement>(
      '[data-testid="game-play"]',
    );
    if (play === null) {
      throw new Error("GamePlay must be mounted before feedback sampling.");
    }

    let inputAt: number | null = null;
    const timeoutId = window.setTimeout(() => {
      observer.disconnect();
      probe.error = "Timed out waiting for a presentation-phase mutation.";
      probe.done = true;
    }, 2_000);
    const observer = new MutationObserver(() => {
      const phase = play.dataset.presentationPhase ?? "missing";
      if (phase === "idle") {
        return;
      }
      if (inputAt === null) {
        window.clearTimeout(timeoutId);
        observer.disconnect();
        probe.error = "The phase changed before the keyboard input was observed.";
        probe.done = true;
        return;
      }

      const observedInputAt = inputAt;
      const mutationAt = performance.now();
      const atMutation = geometry();
      observer.disconnect();
      requestAnimationFrame(() => {
        window.clearTimeout(timeoutId);
        probe.result = {
          phase,
          inputToMutationMs: mutationAt - observedInputAt,
          inputToNextRafMs: performance.now() - observedInputAt,
          atMutation,
          atNextRaf: geometry(),
        };
        probe.done = true;
      });
    });

    window.addEventListener(
      "keydown",
      () => {
        inputAt = performance.now();
      },
      { capture: true, once: true },
    );
    observer.observe(play, {
      attributes: true,
      attributeFilter: ["data-presentation-phase"],
    });
  });
}

async function measureKeyboardFeedback(page: Page): Promise<FeedbackSample> {
  await armFeedbackProbe(page);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => window.__qa10FeedbackProbe?.done === true);

  return page.evaluate(() => {
    const probe = window.__qa10FeedbackProbe;
    if (probe === undefined) {
      throw new Error("QA-10 feedback probe was not installed.");
    }
    if (probe.error !== null) {
      throw new Error(probe.error);
    }
    if (probe.result === null) {
      throw new Error("QA-10 feedback probe completed without a result.");
    }
    return probe.result;
  });
}

async function throttleCpuForInputSampling(
  context: BrowserContext,
  page: Page,
): Promise<void> {
  const session = await context.newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", {
    rate: INPUT_CPU_THROTTLING_RATE,
  });
}

test("production static export meets the LCP and CLS goals", async (
  { page },
  testInfo,
) => {
  await installWebVitalsObservers(page);
  const response = await page.goto("/", { waitUntil: "networkidle" });

  expect(response?.headers()["x-chase-static-export"]).toBe("1");
  await expect(
    page.getByRole("heading", { name: "猫とネズミの おいかけっこ" }),
  ).toBeVisible();
  await waitForLoadedPixels(page);
  const metrics = await waitForStableVitals(page);

  expect(metrics.supportsLcp).toBe(true);
  expect(metrics.supportsLayoutShift).toBe(true);
  expect(metrics.lcpEntryCount).toBeGreaterThan(0);
  expect(metrics.lcp).not.toBeNull();
  expect(metrics.lcp ?? Number.POSITIVE_INFINITY).toBeLessThan(LCP_BUDGET_MS);
  expect(metrics.cls).toBeGreaterThanOrEqual(0);
  expect(metrics.cls).toBeLessThan(CLS_BUDGET);
  await testInfo.attach("qa10-web-vitals.json", {
    body: JSON.stringify(metrics, null, 2),
    contentType: "application/json",
  });
});

test("valid keyboard input begins visual feedback within 100ms without moving the board or D-pad", async ({
  context,
  page,
}, testInfo) => {
  await installWebVitalsObservers(page);
  const response = await page.goto("/", { waitUntil: "networkidle" });
  expect(response?.headers()["x-chase-static-export"]).toBe("1");

  await page.getByRole("button", { name: "ゲームを始める" }).click();
  const play = page.getByTestId("game-play");
  await expect(play).toHaveAttribute("data-presentation-phase", "idle");
  await waitForLoadedPixels(page);
  await throttleCpuForInputSampling(context, page);

  const baselineGeometry = await readGeometry(page);
  const baselineVitals = await readVitals(page);
  const samples: FeedbackSample[] = [];

  for (let index = 0; index < INPUT_SAMPLE_COUNT; index += 1) {
    const sample = await measureKeyboardFeedback(page);
    samples.push(sample);

    expect(sample.phase).toBe("actorsMove");
    expect(sample.atMutation).toEqual(baselineGeometry);
    expect(sample.atNextRaf).toEqual(baselineGeometry);

    await expect(play).toHaveAttribute("data-presentation-phase", "idle", {
      timeout: 2_000,
    });
    await expect(page.getByRole("button", { name: "1手戻す" })).toBeEnabled();
    await page.getByRole("button", { name: "1手戻す" }).click();
    await expect(page.getByRole("group", { name: "ゲーム情報" })).toContainText(
      "手数0",
    );
    expect(await readGeometry(page)).toEqual(baselineGeometry);
  }

  const mutationP95 = percentile(
    samples.map(({ inputToMutationMs }) => inputToMutationMs),
    0.95,
  );
  const nextRafP95 = percentile(
    samples.map(({ inputToNextRafMs }) => inputToNextRafMs),
    0.95,
  );
  expect(mutationP95).toBeLessThan(INPUT_FEEDBACK_BUDGET_MS);
  expect(nextRafP95).toBeLessThan(INPUT_FEEDBACK_BUDGET_MS);

  await waitForLoadedPixels(page);
  const finalVitals = await readVitals(page);
  expect(finalVitals.cls - baselineVitals.cls).toBe(0);
  expect(await readGeometry(page)).toEqual(baselineGeometry);
  await testInfo.attach("qa10-input-feedback.json", {
    body: JSON.stringify(
      {
        sampleCount: samples.length,
        cpuThrottlingRate: INPUT_CPU_THROTTLING_RATE,
        mutationP95,
        nextRafP95,
        baselineGeometry,
        gameplayClsDelta: finalVitals.cls - baselineVitals.cls,
        samples,
      },
      null,
      2,
    ),
    contentType: "application/json",
  });
});
