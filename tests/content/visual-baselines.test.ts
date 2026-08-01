import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  PIXEL_ASSET_MANIFEST,
  type PixelAssetFile,
} from "@/lib/visual";

const BASELINE_DIRECTORY = path.join(
  process.cwd(),
  "tests/e2e/visual-baselines",
);
const MANIFEST_PATH = path.join(BASELINE_DIRECTORY, "manifest.json");
const SPEC_PATH = path.join(process.cwd(), "SPEC.md");

type RegistryEntry = [rowLabel: string, occurrence: number, nodeId: string];
type AssetIdentity = [
  key: string,
  figmaNodeId: string,
  assetPath: string,
  width: number,
  height: number,
  normalizedRgbaSha256: string,
];
type ScreenIdentity = [
  name: string,
  nodeId: string,
  width: number,
  height: number,
  normalizedRgbaSha256: string,
];

interface VisualBaselineScreen {
  name: string;
  nodeId: string;
  width: number;
  height: number;
  encodedSha256: string;
  normalizedRgbaSha256: string;
}

interface BaselineAmendment {
  sharedDataKey: string;
  digestSha256: string;
  evidenceNodeIds: string[];
}

interface ManifestAudit {
  schema: string;
  date: string;
  status: string;
  manifestNodeIds: string[];
  auditNodeId: string;
  assetCount: number;
  assetIdentitySha256: string;
  runtimeManifest: string;
  checks: {
    uniqueKeys: number;
    uniqueFigmaNodeIds: number;
    uniquePaths: number;
    normalizedRgbaSha256Matches: number;
    binaryAlphaAssets: number;
    failures: number;
  };
}

interface CrossFileAudit {
  schema: string;
  date: string;
  status: string;
  specVersion: string;
  figmaFileKey: string;
  pageCount: number;
  registryReferenceCount: number;
  registryUniqueNodeCount: number;
  registrySha256: string;
  assetCount: number;
  assetIdentitySha256: string;
  canonicalScreenCount: number;
  canonicalScreenRgbaAggregateSha256: string;
  amendmentCount: number;
  amendmentAggregateSha256: string;
  failures: number;
}

interface DesignSourceCanonical {
  schema: string;
  baseline: string;
  specVersion: string;
  syncDate: string;
  figmaFileKey: string;
  pages: Array<[nodeId: string, name: string]>;
  registry: RegistryEntry[];
  registryReferenceCount: number;
  registryUniqueNodeCount: number;
  registrySha256: string;
  assets: AssetIdentity[];
  assetCount: number;
  assetIdentitySha256: string;
  fontWoff2Sha256: string;
  screens: ScreenIdentity[];
  canonicalScreenCount: number;
  canonicalScreenRgbaAggregateSha256: string;
  amendments: BaselineAmendment[];
  amendmentCount: number;
  amendmentAggregateSha256: string;
  audits: {
    fig16ManifestAudit: ManifestAudit;
    fig17CrossAudit: CrossFileAudit;
  };
  auditDigests: {
    fig16ManifestAuditSha256: string;
    fig17CrossAuditSha256: string;
  };
  algorithms: Record<string, string>;
  nativeVersionHistory: string;
}

interface VisualBaselineManifest {
  version: number;
  figmaFileKey: string;
  designBaseline: string;
  sourceRevision: {
    schema: string;
    fingerprint: string;
    fingerprintAlgorithm: string;
    canonical: DesignSourceCanonical;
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

const EXPECTED_FINGERPRINT =
  "d1a094f067c0ee2a252648b449266743acaa764fdb3fc24210cecf1daa3f4277";
const CURRENT_SPEC_VERSION = "1.1.4";
const VISUAL_BASELINE_SPEC_VERSION = "1.1.3";
const EXPECTED_REGISTRY_SHA256 =
  "dac47b9126bd17a74669360d34730e5825d36a4a3f0511390caf74d71a235dfe";
const EXPECTED_ASSET_IDENTITY_SHA256 =
  "4e5eae2143130389038a993838708a9c61453dc98fad1b14fc4c070efa903d2a";
const EXPECTED_SCREEN_RGBA_AGGREGATE_SHA256 =
  "44cb62e7a249a9b379a457e0d1c71957e9daa48be05e4cd98bb47674e4f44ffe";
const EXPECTED_AMENDMENT_AGGREGATE_SHA256 =
  "7d33641b96f4020e318528f6ae620d8e45526d3e69730bd479c439d5880306d9";

const EXPECTED_PAGES = [
  ["0:1", "00 Cover & Flow"],
  ["2:2", "01 Foundations"],
  ["2:3", "02 Components"],
  ["2:4", "03 Screens"],
  ["2:5", "04 Prototype & Handoff"],
] as const;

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

const EXPECTED_AMENDMENTS = [
  [
    "chase_game/ui_baseline_amendment_help_v1",
    "0ab42c139e209cb35920ba3524f30de15be9f10abdbea0e5b1da62c55cae5fa8",
  ],
  [
    "chase_game/ui_baseline_amendment_stage3_board_v1",
    "95739ffc7e94f943b1b2e587887b59d595aa62121e0d389606083592c1020e08",
  ],
  [
    "chase_game/ui_baseline_amendment_qa08_focus_v1",
    "64373f523dfd4780726af80ac0984b899c369f4743a0ef4945ee888ce6d9aee7",
  ],
  [
    "chase_game/qa10_loading_shell_v1",
    "2570d47a1058b851af39c338399e85a1b9529f08c571c2fc1eaa1f2411d01301",
  ],
  [
    "chase_game/favicon_asset_v1",
    "c60089169e11cd50233a88a30f36853893ea963f051af11c8d697aaa7c2cb133",
  ],
  [
    "chase_game/ui_baseline_amendment_stagecard_locked_v1",
    "4f7d9b45490b5b4b5b19350761bb611d434a8e575259ae21f4d87f8209facc35",
  ],
] as const;

async function readManifest(): Promise<VisualBaselineManifest> {
  return JSON.parse(
    await readFile(MANIFEST_PATH, "utf8"),
  ) as VisualBaselineManifest;
}

function baselinePath(screen: VisualBaselineScreen): string {
  return path.join(BASELINE_DIRECTORY, `${screen.name}.png`);
}

function sha256(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex");
}

function sha256Json(value: unknown): string {
  return sha256(JSON.stringify(value));
}

function assetIdentity(
  key: string,
  asset: PixelAssetFile,
): AssetIdentity {
  return [
    key,
    asset.figmaNodeId,
    asset.path,
    asset.width,
    asset.height,
    asset.sha256,
  ];
}

function runtimeAssetIdentities(): AssetIdentity[] {
  return [
    assetIdentity("actors.cat", PIXEL_ASSET_MANIFEST.actors.cat),
    assetIdentity("actors.mouse", PIXEL_ASSET_MANIFEST.actors.mouse),
    assetIdentity("actors.capture", PIXEL_ASSET_MANIFEST.capture),
    assetIdentity("tiles.floor", PIXEL_ASSET_MANIFEST.tiles.floor),
    assetIdentity("tiles.wall", PIXEL_ASSET_MANIFEST.tiles.wall),
    assetIdentity("tiles.obstacle", PIXEL_ASSET_MANIFEST.tiles.obstacle),
    assetIdentity("icons.undo", PIXEL_ASSET_MANIFEST.icons.undo),
    assetIdentity("icons.restart", PIXEL_ASSET_MANIFEST.icons.restart),
    assetIdentity("icons.help", PIXEL_ASSET_MANIFEST.icons.help),
    assetIdentity("icons.close", PIXEL_ASSET_MANIFEST.icons.close),
    assetIdentity("icons.up", PIXEL_ASSET_MANIFEST.icons.up),
    assetIdentity("icons.right", PIXEL_ASSET_MANIFEST.icons.right),
    assetIdentity("icons.down", PIXEL_ASSET_MANIFEST.icons.down),
    assetIdentity("icons.left", PIXEL_ASSET_MANIFEST.icons.left),
    assetIdentity("effects.scrim", PIXEL_ASSET_MANIFEST.effects.scrim),
    assetIdentity("headings.title", PIXEL_ASSET_MANIFEST.headings.title),
    assetIdentity(
      "headings.stage-select",
      PIXEL_ASSET_MANIFEST.headings["stage-select"],
    ),
    assetIdentity("headings.help", PIXEL_ASSET_MANIFEST.headings.help),
    assetIdentity(
      "headings.stage-clear",
      PIXEL_ASSET_MANIFEST.headings["stage-clear"],
    ),
    assetIdentity(
      "headings.game-clear",
      PIXEL_ASSET_MANIFEST.headings["game-clear"],
    ),
    assetIdentity("favicon", PIXEL_ASSET_MANIFEST.favicon),
  ];
}

function designSourceRegistry(spec: string): RegistryEntry[] {
  const designSource = spec
    .split("## 1. Design Source")[1]
    ?.split("### 1.2 ")[0];

  expect(designSource).toBeDefined();

  const registry: RegistryEntry[] = [];

  for (const line of designSource?.split("\n") ?? []) {
    if (!line.startsWith("|")) {
      continue;
    }

    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());

    if (cells.length !== 3 || cells[0] === undefined || cells[2] === undefined) {
      continue;
    }

    const nodeIds = Array.from(
      cells[2].matchAll(/node-id=(\d+)-(\d+)/g),
      (match) => `${match[1]}:${match[2]}`,
    );

    nodeIds.forEach((nodeId, index) => {
      registry.push([cells[0] as string, index + 1, nodeId]);
    });
  }

  return registry;
}

async function normalizedRgbaSha256(
  encoded: Buffer,
): Promise<{ width: number; height: number; sha256: string }> {
  const { data, info } = await sharp(encoded, { failOn: "error" })
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] === 0) {
      data[index] = 0;
      data[index + 1] = 0;
      data[index + 2] = 0;
    }
  }

  return { width: info.width, height: info.height, sha256: sha256(data) };
}

describe("Figma visual baselines", () => {
  it("pins the complete v2 Design Source and recomputes its fingerprint", async () => {
    const manifest = await readManifest();
    const { canonical } = manifest.sourceRevision;

    expect({
      version: manifest.version,
      figmaFileKey: manifest.figmaFileKey,
      designBaseline: manifest.designBaseline,
      sourceRevisionSchema: manifest.sourceRevision.schema,
      fingerprintAlgorithm: manifest.sourceRevision.fingerprintAlgorithm,
      capturedAt: manifest.capturedAt,
      captureContract: manifest.captureContract,
    }).toEqual({
      version: 2,
      figmaFileKey: "pFQr7kaDlATR3MP9YDf1Xz",
      designBaseline: "UI-Baseline-SPEC-1.1.3-2026-08-01",
      sourceRevisionSchema: "chase-game-ui-baseline-revision-v2",
      fingerprintAlgorithm:
        "SHA-256(UTF-8 JSON.stringify(sourceRevision.canonical))",
      capturedAt: "2026-08-01",
      captureContract: {
        format: "png",
        scale: "css",
        desktop: { width: 1440, height: 900 },
        mobile: { width: 390, height: 844 },
      },
    });
    expect({
      schema: canonical.schema,
      baseline: canonical.baseline,
      specVersion: canonical.specVersion,
      syncDate: canonical.syncDate,
      figmaFileKey: canonical.figmaFileKey,
      pages: canonical.pages,
      nativeVersionHistory: canonical.nativeVersionHistory,
    }).toEqual({
      schema: "chase-game-ui-baseline-v2",
      baseline: manifest.designBaseline,
      specVersion: VISUAL_BASELINE_SPEC_VERSION,
      syncDate: "2026-08-01",
      figmaFileKey: manifest.figmaFileKey,
      pages: EXPECTED_PAGES,
      nativeVersionHistory:
        "unsupported-by-available-figma-mcp-plugin-api",
    });
    expect(sha256Json(canonical)).toBe(EXPECTED_FINGERPRINT);
    expect(manifest.sourceRevision.fingerprint).toBe(EXPECTED_FINGERPRINT);
  });

  it("derives the explicit registry from Design Source Markdown links", async () => {
    const manifest = await readManifest();
    const spec = await readFile(SPEC_PATH, "utf8");
    const { canonical } = manifest.sourceRevision;
    const registry = designSourceRegistry(spec);

    expect(registry).toEqual(canonical.registry);
    expect(registry).toHaveLength(canonical.registryReferenceCount);
    expect(new Set(registry.map(([, , nodeId]) => nodeId)).size).toBe(
      canonical.registryUniqueNodeCount,
    );
    expect(sha256Json(registry)).toBe(EXPECTED_REGISTRY_SHA256);
    expect(canonical.registrySha256).toBe(EXPECTED_REGISTRY_SHA256);
  });

  it("keeps SPEC 1.1.4 synchronized with the inherited v2 visual baseline", async () => {
    const manifest = await readManifest();
    const spec = await readFile(SPEC_PATH, "utf8");
    const { canonical } = manifest.sourceRevision;

    expect(spec).toContain(
      `| \u4ed5\u69d8\u30d0\u30fc\u30b8\u30e7\u30f3 | ${CURRENT_SPEC_VERSION} |`,
    );
    expect(canonical.specVersion).toBe(VISUAL_BASELINE_SPEC_VERSION);
    expect(spec).toContain("本書1.1.4は16.1のWeb v1リリースwaiverだけを追加");
    expect(spec).toContain(manifest.designBaseline);
    expect(spec).toContain(manifest.sourceRevision.fingerprint);
    expect(spec).toContain(canonical.registrySha256);
    expect(spec).toContain(canonical.assetIdentitySha256);
    expect(spec).toContain(canonical.canonicalScreenRgbaAggregateSha256);
    expect(spec).toContain(canonical.amendmentAggregateSha256);
    expect(spec).toContain(canonical.auditDigests.fig16ManifestAuditSha256);
    expect(spec).toContain(canonical.auditDigests.fig17CrossAuditSha256);
  });

  it("matches all 21 Figma asset identities to PIXEL_ASSET_MANIFEST", async () => {
    const manifest = await readManifest();
    const { canonical } = manifest.sourceRevision;
    const assets = runtimeAssetIdentities();

    expect(assets).toEqual(canonical.assets);
    expect(assets).toHaveLength(21);
    expect(assets).toHaveLength(canonical.assetCount);
    expect(new Set(assets.map(([key]) => key)).size).toBe(21);
    expect(new Set(assets.map(([, nodeId]) => nodeId)).size).toBe(21);
    expect(new Set(assets.map(([, , assetPath]) => assetPath)).size).toBe(21);
    expect(sha256Json(assets)).toBe(EXPECTED_ASSET_IDENTITY_SHA256);
    expect(canonical.assetIdentitySha256).toBe(
      EXPECTED_ASSET_IDENTITY_SHA256,
    );
  });

  it("pins every amendment digest and the two reproducible v2 audits", async () => {
    const manifest = await readManifest();
    const { canonical } = manifest.sourceRevision;

    expect(
      canonical.amendments.map(({ sharedDataKey, digestSha256 }) => [
        sharedDataKey,
        digestSha256,
      ]),
    ).toEqual(EXPECTED_AMENDMENTS);
    expect(canonical.amendments).toHaveLength(canonical.amendmentCount);
    expect(sha256Json(canonical.amendments)).toBe(
      EXPECTED_AMENDMENT_AGGREGATE_SHA256,
    );
    expect(canonical.amendmentAggregateSha256).toBe(
      EXPECTED_AMENDMENT_AGGREGATE_SHA256,
    );

    expect(canonical.audits.fig16ManifestAudit).toEqual({
      schema: "chase-game-pixel-asset-manifest-audit-v2",
      date: canonical.syncDate,
      status: "PASS",
      manifestNodeIds: ["143:4559", "144:4559"],
      auditNodeId: "144:26624",
      assetCount: canonical.assetCount,
      assetIdentitySha256: canonical.assetIdentitySha256,
      runtimeManifest: "lib/visual/pixel-assets.ts#PIXEL_ASSET_MANIFEST",
      checks: {
        uniqueKeys: 21,
        uniqueFigmaNodeIds: 21,
        uniquePaths: 21,
        normalizedRgbaSha256Matches: 21,
        binaryAlphaAssets: 21,
        failures: 0,
      },
    });
    expect(canonical.audits.fig17CrossAudit).toEqual({
      schema: "chase-game-cross-file-audit-v2",
      date: canonical.syncDate,
      status: "PASS",
      specVersion: canonical.specVersion,
      figmaFileKey: canonical.figmaFileKey,
      pageCount: canonical.pages.length,
      registryReferenceCount: canonical.registryReferenceCount,
      registryUniqueNodeCount: canonical.registryUniqueNodeCount,
      registrySha256: canonical.registrySha256,
      assetCount: canonical.assetCount,
      assetIdentitySha256: canonical.assetIdentitySha256,
      canonicalScreenCount: canonical.canonicalScreenCount,
      canonicalScreenRgbaAggregateSha256:
        canonical.canonicalScreenRgbaAggregateSha256,
      amendmentCount: canonical.amendmentCount,
      amendmentAggregateSha256: canonical.amendmentAggregateSha256,
      failures: 0,
    });
    expect(sha256Json(canonical.audits.fig16ManifestAudit)).toBe(
      canonical.auditDigests.fig16ManifestAuditSha256,
    );
    expect(sha256Json(canonical.audits.fig17CrossAudit)).toBe(
      canonical.auditDigests.fig17CrossAuditSha256,
    );
  });

  it("matches every PNG to encoded and normalized RGBA SHA-256", async () => {
    const manifest = await readManifest();
    const { screens } = manifest;
    const screenIdentities = await Promise.all(
      screens.map(async (screen): Promise<ScreenIdentity> => {
        const encoded = await readFile(baselinePath(screen));
        const normalized = await normalizedRgbaSha256(encoded);

        expect(encoded.subarray(0, 8)).toEqual(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        );
        expect(
          { width: normalized.width, height: normalized.height },
          screen.name,
        ).toEqual({ width: screen.width, height: screen.height });
        expect(sha256(encoded), screen.name).toBe(screen.encodedSha256);
        expect(normalized.sha256, screen.name).toBe(
          screen.normalizedRgbaSha256,
        );

        return [
          screen.name,
          screen.nodeId,
          screen.width,
          screen.height,
          normalized.sha256,
        ];
      }),
    );

    expect(
      screens.map(({ name, nodeId, width, height }) => [
        name,
        nodeId,
        width,
        height,
      ]),
    ).toEqual(EXPECTED_SCREENS);
    expect(screenIdentities).toEqual(manifest.sourceRevision.canonical.screens);
    expect(screenIdentities).toHaveLength(
      manifest.sourceRevision.canonical.canonicalScreenCount,
    );
    expect(sha256Json(screenIdentities)).toBe(
      EXPECTED_SCREEN_RGBA_AGGREGATE_SHA256,
    );
    expect(
      manifest.sourceRevision.canonical.canonicalScreenRgbaAggregateSha256,
    ).toBe(EXPECTED_SCREEN_RGBA_AGGREGATE_SHA256);
    expect(new Set(screens.map(({ name }) => name)).size).toBe(16);
    expect(new Set(screens.map(({ nodeId }) => nodeId)).size).toBe(16);
    expect(new Set(screens.map(({ encodedSha256 }) => encodedSha256)).size).toBe(
      16,
    );
    expect(
      new Set(screens.map(({ normalizedRgbaSha256 }) => normalizedRgbaSha256))
        .size,
    ).toBe(16);
  });
});
