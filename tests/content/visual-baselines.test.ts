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
  "b2dc3635cdc250dd4bd80aa44b0c23b057652215253042a7268aa4cf7ed205c6";
const CURRENT_SPEC_VERSION = "1.2.0";
const VISUAL_BASELINE_SPEC_VERSION = "1.2.0";
const EXPECTED_REGISTRY_SHA256 =
  "bda55d0fb0a82a8887d7cfa2c83db85c7feb2da47a171e068cb2deab3248d167";
const EXPECTED_ASSET_IDENTITY_SHA256 =
  "fbaec44c167704dfd243174fec23d2c2847ea4d4fbaffba579b8158914feaa77";
const EXPECTED_SCREEN_RGBA_AGGREGATE_SHA256 =
  "1bda7596671bc5bc2be4ec6fd1fcb7f030b9f7926f674e7b5f4601f7f777afbb";
const EXPECTED_AMENDMENT_AGGREGATE_SHA256 =
  "15101ff6a00667d06a2c514e91b8451f9457d3465f61b738030076cd3b50696e";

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
  [
    "chase_game/ui_baseline_amendment_simultaneous_motion_v1",
    "b4a3036501ab8bce161f2ca81dbc58c8d3b51e181c87d01b95babe939531ca05",
  ],
  [
    "chase_game/ui_baseline_amendment_loop_levels_v1",
    "7de069fe421a7ff19aa52a583a654059cc4a5fe0e1202e66bb73d5313e8132f8",
  ],
  [
    "chase_game/ui_baseline_amendment_cute_frames_v1",
    "c1dae7330a204992d41524151d0344cac6c600bce3427cd59f97ba55b1455a94",
  ],
  [
    "chase_game/ui_baseline_amendment_mascot_hood_v1",
    "fe80dc50d0a6e275bd97a18c51fc44ed36496d72e54886e5867e41c6d69ae650",
  ],
  [
    "chase_game/ui_baseline_amendment_full_frame_mascot_hood_v1",
    "40e9d4eada9d20a5fac611d1c0b6d7c534c4848e7f820c29670e41bd94ce6609",
  ],
  [
    "chase_game/ui_baseline_amendment_diagonal_round_hood_v1",
    "43a0901c789f6be82901a5ce761ea6ce91ca9706675bf484735c77379ce93b15",
  ],
  [
    "chase_game/ui_baseline_amendment_large_cat_hood_v1",
    "d5afce366d8c186810ee6186a71cdf66adcebe753a0032e6d1815033a9959fc9",
  ],
  [
    "chase_game/ui_baseline_amendment_whole_head_cat_hood_v1",
    "94a68c5b78c8d5599e3341bae4b159cf1e69e4c4f216138cb58c3edd8714c24a",
  ],
  [
    "chase_game/ui_baseline_amendment_surface_grid_navigation_v1",
    "17563b3e0deb3c7b62f1d95d1b2309f1ce37fe0eaed31fc262b66c1c3137e252",
  ],
  [
    "chase_game/ui_baseline_amendment_rounded_bold_inner_frames_v1",
    "7d5e5cda8769e02f3f8b6b4dfbfe77eacae11e062ea3f83dcc6bb6e0184053f2",
  ],
  [
    "chase_game/ui_baseline_amendment_help_single_close_v1",
    "c40889cf030f8d00e0f0b8bf0999a4c85f54f5345c91ab1a6f829887e509a7a0",
  ],
  [
    "chase_game/ui_baseline_amendment_hud_edge_slide_v1",
    "c4802f84a45b465030385e99f5ec8e014b5e21472465a70950ec1e83b5848b83",
  ],
  [
    "chase_game/ui_baseline_amendment_hud_best_fixed_background_v1",
    "efe29d54e2cb7fe323ed0cd262ef52dd1663462dbbf7c863b4a3049f1a95f460",
  ],
  [
    "chase_game/ui_baseline_amendment_bidirectional_screen_slide_v1",
    "ec00ff482322d26f2338a3900539f31b7dbca36eb37e132cad0086f0837846ba",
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
    assetIdentity(
      "backgrounds.chase",
      PIXEL_ASSET_MANIFEST.backgrounds.chase,
    ),
    assetIdentity(
      "decorations.catHood.standard",
      PIXEL_ASSET_MANIFEST.decorations.catHood.standard,
    ),
    assetIdentity(
      "decorations.catHood.tall",
      PIXEL_ASSET_MANIFEST.decorations.catHood.tall,
    ),
    assetIdentity(
      "decorations.catHood.result",
      PIXEL_ASSET_MANIFEST.decorations.catHood.result,
    ),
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
      designBaseline: "UI-Baseline-SPEC-1.2.0-2026-08-02",
      sourceRevisionSchema: "chase-game-ui-baseline-revision-v2",
      fingerprintAlgorithm:
        "SHA-256(UTF-8 JSON.stringify(sourceRevision.canonical))",
      capturedAt: "2026-08-03",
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
      syncDate: "2026-08-03",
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

  it("keeps SPEC 1.2.0 synchronized with the twentieth v2 visual amendment", async () => {
    const manifest = await readManifest();
    const spec = await readFile(SPEC_PATH, "utf8");
    const { canonical } = manifest.sourceRevision;

    expect(spec).toContain(
      `| \u4ed5\u69d8\u30d0\u30fc\u30b8\u30e7\u30f3 | ${CURRENT_SPEC_VERSION} |`,
    );
    expect(canonical.specVersion).toBe(VISUAL_BASELINE_SPEC_VERSION);
    expect(spec).toContain("本書1.2.0は全10ステージのループ化に加え");
    expect(spec).toContain(
      "第10補正 — 背景立ち絵の淡色化／猫着ぐるみ頭部輪郭",
    );
    expect(spec).toContain(
      "第11補正 — 全周猫着ぐるみ頭部外枠",
    );
    expect(spec).toContain(
      "第12補正 — 斜め追跡背景／丸型猫着ぐるみ頭部外枠",
    );
    expect(spec).toContain(
      "第13補正 — 承認済み大型猫着ぐるみ頭部外枠",
    );
    expect(spec).toContain(
      "第14補正 — 承認画像準拠の全頭部猫フード",
    );
    expect(spec).toContain(
      "第15補正 — surface角丸／ステージ選択grid／プレイ画面ナビゲーション",
    );
    expect(spec).toContain(
      "chase_game/ui_baseline_amendment_whole_head_cat_hood_v1",
    );
    expect(spec).toContain(
      "chase_game/ui_baseline_amendment_surface_grid_navigation_v1",
    );
    expect(spec).toContain(
      "第16補正 — 内枠の大角丸／太線",
    );
    expect(spec).toContain(
      "chase_game/ui_baseline_amendment_rounded_bold_inner_frames_v1",
    );
    expect(spec).toContain(
      "第17補正 — Help下部「とじる」ボタン削除",
    );
    expect(spec).toContain(
      "chase_game/ui_baseline_amendment_help_single_close_v1",
    );
    expect(spec).toContain(
      "第18補正 — HUD情報階層／画面端スライド遷移",
    );
    expect(spec).toContain(
      "chase_game/ui_baseline_amendment_hud_edge_slide_v1",
    );
    expect(spec).toContain(
      "第19補正 — HUD自己ベスト／移動文言整理／固定背景スライド",
    );
    expect(spec).toContain(
      "chase_game/ui_baseline_amendment_hud_best_fixed_background_v1",
    );
    expect(spec).toContain(
      "第20補正 — 現在画面と次画面の双方向スライド",
    );
    expect(spec).toContain(
      "chase_game/ui_baseline_amendment_bidirectional_screen_slide_v1",
    );
    expect(spec).toContain(manifest.designBaseline);
    expect(spec).toContain(manifest.sourceRevision.fingerprint);
    expect(spec).toContain(canonical.registrySha256);
    expect(spec).toContain(canonical.assetIdentitySha256);
    expect(spec).toContain(canonical.canonicalScreenRgbaAggregateSha256);
    expect(spec).toContain(canonical.amendmentAggregateSha256);
    expect(spec).toContain(canonical.auditDigests.fig16ManifestAuditSha256);
    expect(spec).toContain(canonical.auditDigests.fig17CrossAuditSha256);
  });

  it("matches all 25 Figma asset identities to PIXEL_ASSET_MANIFEST", async () => {
    const manifest = await readManifest();
    const { canonical } = manifest.sourceRevision;
    const assets = runtimeAssetIdentities();

    expect(assets).toEqual(canonical.assets);
    expect(assets).toHaveLength(25);
    expect(assets).toHaveLength(canonical.assetCount);
    expect(new Set(assets.map(([key]) => key)).size).toBe(25);
    expect(new Set(assets.map(([, nodeId]) => nodeId)).size).toBe(25);
    expect(new Set(assets.map(([, , assetPath]) => assetPath)).size).toBe(25);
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
    expect(canonical.amendmentCount).toBe(20);
    expect(canonical.amendments.at(-1)).toEqual({
      sharedDataKey:
        "chase_game/ui_baseline_amendment_bidirectional_screen_slide_v1",
      digestSha256:
        "ec00ff482322d26f2338a3900539f31b7dbca36eb37e132cad0086f0837846ba",
      evidenceNodeIds: [
        "138:2",
        "139:21382",
        "386:21148",
        "408:21152",
        "408:21154",
        "418:4742",
        "418:4759",
        "386:21150",
        "386:21154",
      ],
    });
    expect(sha256Json(canonical.amendments)).toBe(
      EXPECTED_AMENDMENT_AGGREGATE_SHA256,
    );
    expect(canonical.amendmentAggregateSha256).toBe(
      EXPECTED_AMENDMENT_AGGREGATE_SHA256,
    );

    expect(canonical.audits.fig16ManifestAudit).toEqual({
      schema: "chase-game-pixel-asset-manifest-audit-v2",
      date: "2026-08-02",
      status: "PASS",
      manifestNodeIds: [
        "143:4559",
        "144:4559",
        "251:14768",
        "262:32",
        "280:71639",
        "293:18746",
        "315:21116",
      ],
      auditNodeId: "144:26624",
      assetCount: canonical.assetCount,
      assetIdentitySha256: canonical.assetIdentitySha256,
      runtimeManifest: "lib/visual/pixel-assets.ts#PIXEL_ASSET_MANIFEST",
      checks: {
        uniqueKeys: 25,
        uniqueFigmaNodeIds: 25,
        uniquePaths: 25,
        normalizedRgbaSha256Matches: 25,
        binaryAlphaAssets: 25,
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
