import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

const host = "127.0.0.1";
const port = Number.parseInt(process.env.CHASE_LIGHTHOUSE_PORT ?? "3400", 10);
const runCount = Number.parseInt(process.env.CHASE_LIGHTHOUSE_RUNS ?? "3", 10);
const url = `http://${host}:${port}`;
const artifactDirectory = resolve("test-results/qa10");

const goals = {
  performance: 0.9,
  accessibility: 0.95,
  lcpMs: 2_500,
  cls: 0.1,
};

// SPEC 13.2 treats Lighthouse scores as goals, not hard release gates. These
// wider guardrails only fail clear regressions while the report still shows
// whether every canonical goal was met.
const regressionGuardrails = {
  performance: 0.8,
  accessibility: 0.95,
  lcpMs: 4_000,
  cls: 0.1,
};

function assertConfiguration() {
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new RangeError("CHASE_LIGHTHOUSE_PORT must be a valid TCP port.");
  }
  if (!Number.isInteger(runCount) || runCount < 3 || runCount > 9) {
    throw new RangeError("CHASE_LIGHTHOUSE_RUNS must be an integer from 3 to 9.");
  }
}

async function waitForServer(server) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Static server exited with code ${server.exitCode}.`);
    }
    try {
      const response = await fetch(url);
      if (response.ok && response.headers.get("x-chase-static-export") === "1") {
        return;
      }
    } catch {
      // The server has not bound its port yet.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 100));
  }
  throw new Error(`Static server did not become ready at ${url}.`);
}

function requireNumericAudit(lhr, auditId) {
  const value = lhr.audits[auditId]?.numericValue;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`Lighthouse audit ${auditId} has no numeric value.`);
  }
  return value;
}

function requireCategoryScore(lhr, categoryId) {
  const value = lhr.categories[categoryId]?.score;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`Lighthouse category ${categoryId} has no score.`);
  }
  return value;
}

function median(values) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[middle];
  }
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

function round(value, digits = 3) {
  return Number(value.toFixed(digits));
}

function summarize(runs) {
  return {
    performance: median(runs.map((run) => run.performance)),
    accessibility: median(runs.map((run) => run.accessibility)),
    lcpMs: median(runs.map((run) => run.lcpMs)),
    cls: median(runs.map((run) => run.cls)),
    fcpMs: median(runs.map((run) => run.fcpMs)),
    tbtMs: median(runs.map((run) => run.tbtMs)),
  };
}

function roundSummary(summary) {
  return {
    performance: round(summary.performance),
    accessibility: round(summary.accessibility),
    lcpMs: round(summary.lcpMs, 1),
    cls: round(summary.cls, 4),
    fcpMs: round(summary.fcpMs, 1),
    tbtMs: round(summary.tbtMs, 1),
  };
}

function thresholdStatus(summary, thresholds) {
  return {
    performance: summary.performance >= thresholds.performance,
    accessibility: summary.accessibility >= thresholds.accessibility,
    lcpMs: summary.lcpMs < thresholds.lcpMs,
    cls: summary.cls < thresholds.cls,
  };
}

async function stopProcess(child) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return;
  }
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolveExit) => child.once("exit", resolveExit)),
    new Promise((resolveDelay) => setTimeout(resolveDelay, 3_000)),
  ]);
  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
  }
}

async function runLighthouseAudit(index) {
  const chromeProfileDirectory = await mkdtemp(
    join(tmpdir(), "chase-qa10-chrome-"),
  );
  let chrome;
  try {
    chrome = await launch({
      chromePath: process.env.CHROME_PATH ?? chromium.executablePath(),
      // chrome-launcher converts its profile argument to a Windows path under
      // WSL even when the selected Playwright Chromium binary is Linux-native.
      // The final explicit flag keeps the profile absolute and outside the repo.
      chromeFlags: [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        `--user-data-dir=${chromeProfileDirectory}`,
      ],
      logLevel: "error",
      // Linux can unlink this profile after Chrome exits. Native Windows lets
      // chrome-launcher own its log directory to avoid deleting an open file.
      userDataDir:
        process.platform === "win32" ? undefined : chromeProfileDirectory,
    });

    const result = await lighthouse(url, {
      disableFullPageScreenshot: true,
      formFactor: "mobile",
      locale: "ja",
      logLevel: "error",
      onlyCategories: ["performance", "accessibility"],
      output: "json",
      port: chrome.port,
    });
    if (result === undefined) {
      throw new Error(`Lighthouse run ${index + 1} returned no result.`);
    }

    return {
      run: index + 1,
      performance: requireCategoryScore(result.lhr, "performance"),
      accessibility: requireCategoryScore(result.lhr, "accessibility"),
      lcpMs: requireNumericAudit(result.lhr, "largest-contentful-paint"),
      cls: requireNumericAudit(result.lhr, "cumulative-layout-shift"),
      fcpMs: requireNumericAudit(result.lhr, "first-contentful-paint"),
      tbtMs: requireNumericAudit(result.lhr, "total-blocking-time"),
    };
  } finally {
    if (chrome !== undefined) {
      await chrome.kill();
    }
    await rm(chromeProfileDirectory, { recursive: true, force: true });
  }
}

async function main() {
  assertConfiguration();
  const server = spawn(
    process.execPath,
    ["tests/e2e/support/static-export-server.mjs"],
    {
      cwd: process.cwd(),
      env: { ...process.env, CHASE_STATIC_PORT: String(port) },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  server.stdout.on("data", (chunk) => process.stdout.write(chunk));

  try {
    await waitForServer(server);
    const runs = [];
    for (let index = 0; index < runCount; index += 1) {
      const run = await runLighthouseAudit(index);
      runs.push(run);
      process.stdout.write(
        `Lighthouse ${index + 1}/${runCount}: performance=${Math.round(run.performance * 100)}, accessibility=${Math.round(run.accessibility * 100)}, LCP=${Math.round(run.lcpMs)}ms, CLS=${run.cls.toFixed(4)}\n`,
      );
    }

    const rawMedian = summarize(runs);
    const summary = roundSummary(rawMedian);
    const goalStatus = thresholdStatus(rawMedian, goals);
    const guardrailStatus = thresholdStatus(
      rawMedian,
      regressionGuardrails,
    );
    const report = {
      schemaVersion: 1,
      measuredAt: new Date().toISOString(),
      lighthouseVersion: runs.length > 0 ? "13.3.0" : null,
      runCount,
      url,
      runs,
      median: summary,
      goals,
      goalStatus,
      regressionGuardrails,
      guardrailStatus,
    };

    await mkdir(artifactDirectory, { recursive: true });
    await writeFile(
      resolve(artifactDirectory, "lighthouse-summary.json"),
      `${JSON.stringify(report, null, 2)}\n`,
      "utf8",
    );
    process.stdout.write(
      `Lighthouse median: performance=${Math.round(summary.performance * 100)}, accessibility=${Math.round(summary.accessibility * 100)}, LCP=${Math.round(summary.lcpMs)}ms, CLS=${summary.cls.toFixed(4)}, FCP=${Math.round(summary.fcpMs)}ms, TBT=${Math.round(summary.tbtMs)}ms\n`,
    );
    process.stdout.write(`Canonical goals: ${JSON.stringify(goalStatus)}\n`);

    const failedGuardrails = Object.entries(guardrailStatus)
      .filter(([, passed]) => !passed)
      .map(([metric]) => metric);
    if (failedGuardrails.length > 0) {
      throw new Error(
        `Lighthouse regression guardrails failed: ${failedGuardrails.join(", ")}.`,
      );
    }
  } finally {
    await stopProcess(server);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
