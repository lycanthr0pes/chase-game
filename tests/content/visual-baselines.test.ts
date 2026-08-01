import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

const BASELINE_DIRECTORY = path.join(
  process.cwd(),
  "tests/e2e/visual-baselines",
);
const MANIFEST_PATH = path.join(BASELINE_DIRECTORY, "manifest.json");

interface VisualBaselineScreen {
  name: string;
  nodeId: string;
  width: number;
  height: number;
  encodedSha256: string;
}

interface VisualBaselineManifest {
  version: number;
  figmaFileKey: string;
  designBaseline: string;
  sourceRevision: {
    baseFingerprint: string;
    amendments: string[];
  };
  capturedAt: string;
  captureContract: {
    format: string;
    scale: string;
    desktop: { width: number; height: number };
    mobile: { width: number; height: number };
  };
  screens: VisualBaselineScreen[];
}

const EXPECTED_SCREENS = [
  ["title-desktop", "108:3", 1440, 900],
  ["title-mobile", "108:4", 390, 844],
  ["stage-select-desktop", "108:5", 1440, 900],
  ["stage-select-mobile", "108:6", 390, 844],
  ["play-ready-desktop", "108:7", 1440, 900],
  ["play-ready-mobile", "108:8", 390, 844],
  ["mouse-moving-desktop", "108:9", 1440, 900],
  ["mouse-moving-mobile", "108:10", 390, 844],
  ["invalid-desktop", "108:11", 1440, 900],
  ["invalid-mobile", "108:12", 390, 844],
  ["help-desktop", "108:13", 1440, 900],
  ["help-mobile", "108:14", 390, 844],
  ["stage-clear-desktop", "108:15", 1440, 900],
  ["stage-clear-mobile", "108:16", 390, 844],
  ["game-clear-desktop", "108:17", 1440, 900],
  ["game-clear-mobile", "108:18", 390, 844],
] as const;

async function readManifest(): Promise<VisualBaselineManifest> {
  return JSON.parse(
    await readFile(MANIFEST_PATH, "utf8"),
  ) as VisualBaselineManifest;
}

function baselinePath(screen: VisualBaselineScreen): string {
  return path.join(BASELINE_DIRECTORY, `${screen.name}.png`);
}

describe("Figma visual baselines", () => {
  it("pins the canonical Figma source and exact screen-to-node mapping", async () => {
    const manifest = await readManifest();
    const { screens } = manifest;

    expect({
      version: manifest.version,
      figmaFileKey: manifest.figmaFileKey,
      designBaseline: manifest.designBaseline,
      sourceRevision: manifest.sourceRevision,
      capturedAt: manifest.capturedAt,
      captureContract: manifest.captureContract,
    }).toEqual({
      version: 1,
      figmaFileKey: "pFQr7kaDlATR3MP9YDf1Xz",
      designBaseline: "UI-Baseline-SPEC-1.1.0-2026-08-01",
      sourceRevision: {
        baseFingerprint:
          "2fbf9dd1f0e1b0ed3e8de2675c684fec67c9d7b5ee030be50f79208e167e1a75",
        amendments: [
          "chase_game/ui_baseline_amendment_help_v1",
          "chase_game/ui_baseline_amendment_stage3_board_v1",
        ],
      },
      capturedAt: "2026-08-01",
      captureContract: {
        format: "png",
        scale: "css",
        desktop: { width: 1440, height: 900 },
        mobile: { width: 390, height: 844 },
      },
    });
    expect(
      screens.map(({ name, nodeId, width, height }) => [
        name,
        nodeId,
        width,
        height,
      ]),
    ).toEqual(EXPECTED_SCREENS);
    expect(new Set(screens.map(({ name }) => name)).size).toBe(16);
    expect(new Set(screens.map(({ nodeId }) => nodeId)).size).toBe(16);
    expect(
      new Set(screens.map(({ encodedSha256 }) => encodedSha256)).size,
    ).toBe(16);
    expect(screens.every(({ encodedSha256 }) => /^[a-f0-9]{64}$/.test(encodedSha256))).toBe(
      true,
    );
  });

  it("matches every PNG to its manifest dimensions and encoded SHA-256", async () => {
    const { screens } = await readManifest();

    await Promise.all(
      screens.map(async (screen) => {
        const encoded = await readFile(baselinePath(screen));
        const metadata = await sharp(encoded, { failOn: "error" }).metadata();
        const encodedSha256 = createHash("sha256")
          .update(encoded)
          .digest("hex");

        expect(encoded.subarray(0, 8)).toEqual(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        );
        expect(metadata.format).toBe("png");
        expect(
          { width: metadata.width, height: metadata.height },
          screen.name,
        ).toEqual({ width: screen.width, height: screen.height });
        expect(encodedSha256, screen.name).toBe(screen.encodedSha256);
      }),
    );
  });
});
