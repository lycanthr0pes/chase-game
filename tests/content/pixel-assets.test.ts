import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import {
  CAT_HOOD_FRAME_CONTRACT,
  CAT_HOOD_GEOMETRY,
  CAT_HOOD_SOURCE_WIDTH,
  CAT_HOOD_VARIANT_ORDER,
  CAPTURE_FRAME_ORDER,
  CHASE_BACKGROUND_TILE_SIZE,
  PIXEL_ASSET_MANIFEST,
  PIXEL_ASSET_SCALE_ORDER,
  SPRITE_CELL_SIZE,
  type PixelAssetFile,
} from "@/lib/visual";

const PUBLIC_DIRECTORY = path.join(process.cwd(), "public");

interface AssetEntry {
  key: string;
  file: PixelAssetFile;
  alphaValues: readonly number[];
}

interface DecodedAsset {
  width: number;
  height: number;
  pixels: Buffer;
  alphaValues: readonly number[];
}

interface PixelBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  opaquePixelCount: number;
}

interface SheetCrop {
  row: number;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
  pixels: Buffer;
}

interface BoundaryContrastReport {
  boundaryPixelCount: number;
  passingPixelCount: number;
  passingRatio: number;
  minimumContrast: number;
}

const BASE_ASSETS = [
  {
    key: "actors.cat",
    file: PIXEL_ASSET_MANIFEST.actors.cat,
    alphaValues: [0, 255],
  },
  {
    key: "actors.mouse",
    file: PIXEL_ASSET_MANIFEST.actors.mouse,
    alphaValues: [0, 255],
  },
  {
    key: "favicon",
    file: PIXEL_ASSET_MANIFEST.favicon,
    alphaValues: [255],
  },
  {
    key: "actors.capture",
    file: PIXEL_ASSET_MANIFEST.capture,
    alphaValues: [0, 255],
  },
  {
    key: "tiles.floor",
    file: PIXEL_ASSET_MANIFEST.tiles.floor,
    alphaValues: [255],
  },
  {
    key: "tiles.wall",
    file: PIXEL_ASSET_MANIFEST.tiles.wall,
    alphaValues: [255],
  },
  {
    key: "tiles.obstacle",
    file: PIXEL_ASSET_MANIFEST.tiles.obstacle,
    alphaValues: [255],
  },
  {
    key: "icons.undo",
    file: PIXEL_ASSET_MANIFEST.icons.undo,
    alphaValues: [0, 255],
  },
  {
    key: "icons.restart",
    file: PIXEL_ASSET_MANIFEST.icons.restart,
    alphaValues: [0, 255],
  },
  {
    key: "icons.help",
    file: PIXEL_ASSET_MANIFEST.icons.help,
    alphaValues: [0, 255],
  },
  {
    key: "icons.close",
    file: PIXEL_ASSET_MANIFEST.icons.close,
    alphaValues: [0, 255],
  },
  {
    key: "icons.up",
    file: PIXEL_ASSET_MANIFEST.icons.up,
    alphaValues: [0, 255],
  },
  {
    key: "icons.right",
    file: PIXEL_ASSET_MANIFEST.icons.right,
    alphaValues: [0, 255],
  },
  {
    key: "icons.down",
    file: PIXEL_ASSET_MANIFEST.icons.down,
    alphaValues: [0, 255],
  },
  {
    key: "icons.left",
    file: PIXEL_ASSET_MANIFEST.icons.left,
    alphaValues: [0, 255],
  },
  {
    key: "effects.scrim",
    file: PIXEL_ASSET_MANIFEST.effects.scrim,
    alphaValues: [0, 255],
  },
  {
    key: "headings.title",
    file: PIXEL_ASSET_MANIFEST.headings.title,
    alphaValues: [0, 255],
  },
  {
    key: "headings.stage-select",
    file: PIXEL_ASSET_MANIFEST.headings["stage-select"],
    alphaValues: [0, 255],
  },
  {
    key: "headings.help",
    file: PIXEL_ASSET_MANIFEST.headings.help,
    alphaValues: [0, 255],
  },
  {
    key: "headings.stage-clear",
    file: PIXEL_ASSET_MANIFEST.headings["stage-clear"],
    alphaValues: [0, 255],
  },
  {
    key: "headings.game-clear",
    file: PIXEL_ASSET_MANIFEST.headings["game-clear"],
    alphaValues: [0, 255],
  },
] as const satisfies readonly AssetEntry[];

const MANIFEST = PIXEL_ASSET_MANIFEST;
const DECORATION_ASSETS: readonly AssetEntry[] = [
  {
    key: "backgrounds.chase",
    file: MANIFEST.backgrounds.chase,
    alphaValues: [255],
  },
  {
    key: "decorations.catHood.standard",
    file: MANIFEST.decorations.catHood.standard,
    alphaValues: [0, 255],
  },
  {
    key: "decorations.catHood.tall",
    file: MANIFEST.decorations.catHood.tall,
    alphaValues: [0, 255],
  },
  {
    key: "decorations.catHood.result",
    file: MANIFEST.decorations.catHood.result,
    alphaValues: [0, 255],
  },
];
const ASSETS: readonly AssetEntry[] = [
  ...BASE_ASSETS,
  ...DECORATION_ASSETS,
];

const EXPECTED_IDENTITIES = [
  ["actors.cat", "26:77", "/assets/pixel/actors/cat.png", 96, 128],
  ["actors.mouse", "30:1257", "/assets/pixel/actors/mouse.png", 96, 128],
  ["favicon", "25:262", "/assets/pixel/icons/favicon.png", 32, 32],
  ["actors.capture", "34:1830", "/assets/pixel/actors/capture.png", 128, 32],
  ["tiles.floor", "19:53", "/assets/pixel/tiles/floor.png", 32, 32],
  ["tiles.wall", "19:62", "/assets/pixel/tiles/wall.png", 32, 32],
  ["tiles.obstacle", "19:70", "/assets/pixel/tiles/obstacle.png", 32, 32],
  ["icons.undo", "14:2", "/assets/pixel/icons/undo.png", 16, 16],
  ["icons.restart", "14:9", "/assets/pixel/icons/restart.png", 16, 16],
  ["icons.help", "14:17", "/assets/pixel/icons/help.png", 16, 16],
  ["icons.close", "14:24", "/assets/pixel/icons/close.png", 16, 16],
  ["icons.up", "14:37", "/assets/pixel/icons/up.png", 16, 16],
  ["icons.right", "14:42", "/assets/pixel/icons/right.png", 16, 16],
  ["icons.down", "14:49", "/assets/pixel/icons/down.png", 16, 16],
  ["icons.left", "14:54", "/assets/pixel/icons/left.png", 16, 16],
  ["effects.scrim", "40:2000", "/assets/pixel/effects/scrim.png", 4, 4],
  ["headings.title", "45:2046", "/assets/pixel/headings/title.png", 209, 16],
  [
    "headings.stage-select",
    "45:2354",
    "/assets/pixel/headings/stage-select.png",
    135,
    16,
  ],
  ["headings.help", "45:2546", "/assets/pixel/headings/help.png", 83, 16],
  [
    "headings.stage-clear",
    "45:2704",
    "/assets/pixel/headings/stage-clear.png",
    117,
    16,
  ],
  [
    "headings.game-clear",
    "45:2843",
    "/assets/pixel/headings/game-clear.png",
    100,
    16,
  ],
  [
    "backgrounds.chase",
    "220:22583",
    "/assets/pixel/backgrounds/chase-pattern.png",
    192,
    192,
  ],
  [
    "decorations.catHood.standard",
    "306:17888",
    "/assets/pixel/decorations/cat-hood-standard.png",
    384,
    468,
  ],
  [
    "decorations.catHood.tall",
    "310:17888",
    "/assets/pixel/decorations/cat-hood-tall.png",
    384,
    800,
  ],
  [
    "decorations.catHood.result",
    "311:17886",
    "/assets/pixel/decorations/cat-hood-result.png",
    384,
    520,
  ],
] as const;

function publicPath(assetPath: PixelAssetFile["path"]): string {
  return path.join(PUBLIC_DIRECTORY, assetPath.slice(1));
}

async function normalizedRgba(assetPath: string): Promise<DecodedAsset> {
  const encoded = await readFile(assetPath);

  expect(encoded.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  );

  const { data, info } = await sharp(encoded, { failOn: "error" })
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const alphaValues = new Set<number>();

  for (let offset = 0; offset < data.length; offset += 4) {
    const alpha = data[offset + 3];
    alphaValues.add(alpha);

    if (alpha === 0) {
      data[offset] = 0;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
    }
  }

  return {
    width: info.width,
    height: info.height,
    pixels: data,
    alphaValues: [...alphaValues].sort((left, right) => left - right),
  };
}

function opaqueBounds(
  pixels: Buffer,
  width: number,
  height: number,
): PixelBounds | null {
  expect(pixels).toHaveLength(width * height * 4);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let opaquePixelCount = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (pixels[(y * width + x) * 4 + 3] === 0) {
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      opaquePixelCount += 1;
    }
  }

  if (opaquePixelCount === 0) {
    return null;
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    opaquePixelCount,
  };
}

function requireOpaqueBounds(
  pixels: Buffer,
  width: number,
  height: number,
): PixelBounds {
  const bounds = opaqueBounds(pixels, width, height);

  expect(bounds).not.toBeNull();
  if (!bounds) {
    throw new Error("Expected the pixel crop to contain opaque pixels");
  }

  return bounds;
}

function cropRgba(
  source: DecodedAsset,
  x: number,
  y: number,
  width: number,
  height: number,
): Buffer {
  for (const value of [x, y, width, height]) {
    if (!Number.isInteger(value)) {
      throw new Error("Pixel crop coordinates and dimensions must be integers");
    }
  }

  if (
    x < 0 ||
    y < 0 ||
    width <= 0 ||
    height <= 0 ||
    x + width > source.width ||
    y + height > source.height
  ) {
    throw new Error("Pixel crop exceeds its source sheet boundary");
  }

  const crop = Buffer.alloc(width * height * 4);

  for (let cropY = 0; cropY < height; cropY += 1) {
    const sourceStart =
      ((y + cropY) * source.width + x) * 4;
    const sourceEnd = sourceStart + width * 4;
    const targetStart = cropY * width * 4;

    source.pixels.copy(crop, targetStart, sourceStart, sourceEnd);
  }

  return crop;
}

function cropSheet(
  source: DecodedAsset,
  columns: number,
  rows: number,
): { crops: readonly SheetCrop[]; coverage: Uint8Array } {
  expect(source.width).toBe(columns * SPRITE_CELL_SIZE);
  expect(source.height).toBe(rows * SPRITE_CELL_SIZE);

  const crops: SheetCrop[] = [];
  const coverage = new Uint8Array(source.width * source.height);

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * SPRITE_CELL_SIZE;
      const y = row * SPRITE_CELL_SIZE;

      expect(x + SPRITE_CELL_SIZE).toBeLessThanOrEqual(source.width);
      expect(y + SPRITE_CELL_SIZE).toBeLessThanOrEqual(source.height);

      for (let cropY = y; cropY < y + SPRITE_CELL_SIZE; cropY += 1) {
        for (let cropX = x; cropX < x + SPRITE_CELL_SIZE; cropX += 1) {
          coverage[cropY * source.width + cropX] += 1;
        }
      }

      crops.push({
        row,
        column,
        x,
        y,
        width: SPRITE_CELL_SIZE,
        height: SPRITE_CELL_SIZE,
        pixels: cropRgba(
          source,
          x,
          y,
          SPRITE_CELL_SIZE,
          SPRITE_CELL_SIZE,
        ),
      });
    }
  }

  return { crops, coverage };
}

function cropSha256(pixels: Buffer): string {
  return createHash("sha256").update(pixels).digest("hex");
}

function opaqueMask(pixels: Buffer, width: number, height: number): Uint8Array {
  expect(pixels).toHaveLength(width * height * 4);

  return Uint8Array.from(
    { length: width * height },
    (_, index) => (pixels[index * 4 + 3] === 255 ? 1 : 0),
  );
}

function opaqueBoundaryMask(
  mask: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  expect(mask).toHaveLength(width * height);

  const boundary = new Uint8Array(mask.length);
  const offsets = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;

      if (mask[index] === 0) {
        continue;
      }

      boundary[index] = offsets.some(([offsetX, offsetY]) => {
        const adjacentX = x + offsetX;
        const adjacentY = y + offsetY;

        return (
          adjacentX < 0 ||
          adjacentX >= width ||
          adjacentY < 0 ||
          adjacentY >= height ||
          mask[adjacentY * width + adjacentX] === 0
        );
      })
        ? 1
        : 0;
    }
  }

  return boundary;
}

function symmetricDifferenceRatio(
  left: Uint8Array,
  right: Uint8Array,
): number {
  expect(left).toHaveLength(right.length);

  let unionCount = 0;
  let differenceCount = 0;

  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== 0 || right[index] !== 0) {
      unionCount += 1;
    }
    if (left[index] !== right[index]) {
      differenceCount += 1;
    }
  }

  expect(unionCount).toBeGreaterThan(0);
  return differenceCount / unionCount;
}

function linearSrgbChannel(channel: number): number {
  const normalized = channel / 255;

  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function pixelLuminance(pixels: Buffer, pixelIndex: number): number {
  const offset = pixelIndex * 4;

  return (
    0.2126 * linearSrgbChannel(pixels[offset]) +
    0.7152 * linearSrgbChannel(pixels[offset + 1]) +
    0.0722 * linearSrgbChannel(pixels[offset + 2])
  );
}

function contrastRatio(left: number, right: number): number {
  const lighter = Math.max(left, right);
  const darker = Math.min(left, right);

  return (lighter + 0.05) / (darker + 0.05);
}

function boundaryContrastAgainstFloor(
  actorPixels: Buffer,
  floorPixels: Buffer,
  width: number,
  height: number,
): BoundaryContrastReport {
  expect(floorPixels).toHaveLength(actorPixels.length);

  const boundary = opaqueBoundaryMask(
    opaqueMask(actorPixels, width, height),
    width,
    height,
  );
  let boundaryPixelCount = 0;
  let passingPixelCount = 0;
  let minimumContrast = Number.POSITIVE_INFINITY;

  for (let pixelIndex = 0; pixelIndex < boundary.length; pixelIndex += 1) {
    if (boundary[pixelIndex] === 0) {
      continue;
    }

    boundaryPixelCount += 1;
    const ratio = contrastRatio(
      pixelLuminance(actorPixels, pixelIndex),
      pixelLuminance(floorPixels, pixelIndex),
    );

    minimumContrast = Math.min(minimumContrast, ratio);
    if (ratio >= 3) {
      passingPixelCount += 1;
    }
  }

  expect(boundaryPixelCount).toBeGreaterThan(0);

  return {
    boundaryPixelCount,
    passingPixelCount,
    passingRatio: passingPixelCount / boundaryPixelCount,
    minimumContrast,
  };
}

function rgbaSha256(width: number, height: number, pixels: Buffer): string {
  const dimensions = Buffer.alloc(8);
  dimensions.writeUInt32BE(width, 0);
  dimensions.writeUInt32BE(height, 4);

  return createHash("sha256")
    .update(dimensions)
    .update(pixels)
    .digest("hex");
}

describe("Figma Pixel Asset Manifest", () => {
  it("keeps every canonical identity unique and pins the v1 base", () => {
    expect(PIXEL_ASSET_MANIFEST.tileSize).toBe(32);
    expect(PIXEL_ASSET_MANIFEST.actorSize).toBe(24);
    expect(BASE_ASSETS).toHaveLength(21);

    expect(
      BASE_ASSETS.map(({ key, file }) => [
        key,
        file.figmaNodeId,
        file.path,
        file.width,
        file.height,
      ]),
    ).toEqual(EXPECTED_IDENTITIES.slice(0, BASE_ASSETS.length));

    expect(
      ASSETS.map(({ key, file }) => [
        key,
        file.figmaNodeId,
        file.path,
        file.width,
        file.height,
      ]),
    ).toEqual(EXPECTED_IDENTITIES);

    expect(MANIFEST.version).toBe(3);
    expect(ASSETS).toHaveLength(25);
    expect(new Set(ASSETS.map(({ key }) => key))).toHaveLength(ASSETS.length);
    expect(new Set(ASSETS.map(({ file }) => file.figmaNodeId))).toHaveLength(
      ASSETS.length,
    );
    expect(new Set(ASSETS.map(({ file }) => file.path))).toHaveLength(
      ASSETS.length,
    );

    for (const { file } of ASSETS) {
      expect(file.figmaNodeId).toMatch(/^\d+:\d+$/);
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it("makes the chase background and coherent cat-hood variants an atomic v3 extension", () => {
    const background = MANIFEST.backgrounds.chase;
    const catHood = MANIFEST.decorations.catHood;

    expect(MANIFEST.version).toBe(3);
    expect(background).toMatchObject({
      path: "/assets/pixel/backgrounds/chase-pattern.png",
      width: CHASE_BACKGROUND_TILE_SIZE,
      height: CHASE_BACKGROUND_TILE_SIZE,
      repeat: "repeat",
      logicalScales: PIXEL_ASSET_SCALE_ORDER,
    });
    expect(Object.keys(catHood)).toEqual(CAT_HOOD_VARIANT_ORDER);
    expect(catHood.standard).toMatchObject({
      kind: "nine-slice",
      path: "/assets/pixel/decorations/cat-hood-standard.png",
      width: CAT_HOOD_SOURCE_WIDTH,
      height: 468,
      figmaNodeId: "306:17888",
      ...CAT_HOOD_GEOMETRY.standard,
      logicalScales: PIXEL_ASSET_SCALE_ORDER,
    });
    expect(catHood.tall).toMatchObject({
      kind: "nine-slice",
      path: "/assets/pixel/decorations/cat-hood-tall.png",
      width: CAT_HOOD_SOURCE_WIDTH,
      height: 800,
      figmaNodeId: "310:17888",
      ...CAT_HOOD_GEOMETRY.tall,
      logicalScales: PIXEL_ASSET_SCALE_ORDER,
    });
    expect(catHood.result).toMatchObject({
      kind: "nine-slice",
      path: "/assets/pixel/decorations/cat-hood-result.png",
      width: CAT_HOOD_SOURCE_WIDTH,
      height: 520,
      figmaNodeId: "311:17886",
      ...CAT_HOOD_GEOMETRY.result,
      logicalScales: PIXEL_ASSET_SCALE_ORDER,
    });
  });

  it("keeps the chase actors on one seamless alternating diagonal", async () => {
    const [background, cat, mouse] = await Promise.all([
      normalizedRgba(publicPath(MANIFEST.backgrounds.chase.path)),
      normalizedRgba(publicPath(MANIFEST.actors.cat.path)),
      normalizedRgba(publicPath(MANIFEST.actors.mouse.path)),
    ]);
    const sky = [199, 234, 244, 255] as const;
    const placements = [
      { x: 0, y: 0, actor: "cat", direction: "right" },
      { x: 48, y: 48, actor: "mouse", direction: "left" },
      { x: 96, y: 96, actor: "cat", direction: "left" },
      { x: 144, y: 144, actor: "mouse", direction: "left" },
    ] as const;
    const actorSheets = { cat, mouse } as const;
    const directionRow = { up: 0, right: 1, down: 2, left: 3 } as const;
    const cropHashes: string[] = [];

    for (const placement of placements) {
      const crop = cropRgba(
        background,
        placement.x,
        placement.y,
        SPRITE_CELL_SIZE,
        SPRITE_CELL_SIZE,
      );
      expect(requireOpaqueBounds(crop, 32, 32).opaquePixelCount).toBe(1024);
      expect(
        Array.from({ length: crop.length / 4 }).some((_, pixelIndex) =>
          crop
            .subarray(pixelIndex * 4, pixelIndex * 4 + 4)
            .some((channel, channelIndex) => channel !== sky[channelIndex]),
        ),
      ).toBe(true);

      const actor = actorSheets[placement.actor];
      const idle = cropRgba(
        actor,
        0,
        directionRow[placement.direction] * SPRITE_CELL_SIZE,
        SPRITE_CELL_SIZE,
        SPRITE_CELL_SIZE,
      );
      const sourceSilhouette = Buffer.alloc(SPRITE_CELL_SIZE ** 2);
      const backgroundSilhouette = Buffer.alloc(SPRITE_CELL_SIZE ** 2);
      for (let pixelIndex = 0; pixelIndex < sourceSilhouette.length; pixelIndex += 1) {
        sourceSilhouette[pixelIndex] = idle[pixelIndex * 4 + 3] === 255 ? 1 : 0;
        backgroundSilhouette[pixelIndex] = crop
          .subarray(pixelIndex * 4, pixelIndex * 4 + 4)
          .some((channel, channelIndex) => channel !== sky[channelIndex])
          ? 1
          : 0;
      }
      expect(backgroundSilhouette, `${placement.actor}/${placement.direction}`).toEqual(
        sourceSilhouette,
      );
      cropHashes.push(cropSha256(crop));
    }

    expect(cropHashes[0]).not.toBe(cropHashes[2]);
    expect(cropHashes[1]).toBe(cropHashes[3]);

    for (let y = 0; y < background.height; y += 1) {
      for (let x = 0; x < background.width; x += 1) {
        const declared = placements.some(
          (placement) =>
            x >= placement.x
            && x < placement.x + SPRITE_CELL_SIZE
            && y >= placement.y
            && y < placement.y + SPRITE_CELL_SIZE,
        );
        if (declared) {
          continue;
        }
        const offset = (y * background.width + x) * 4;
        expect([...background.pixels.subarray(offset, offset + 4)]).toEqual(
          sky,
        );
      }
    }
  });

  it("contains no unregistered PNG in the canonical asset directory", async () => {
    const assetDirectory = path.join(PUBLIC_DIRECTORY, "assets", "pixel");
    const registeredPaths = ASSETS.map(({ file }) => file.path).sort();
    const diskPaths = (await readdir(assetDirectory, { recursive: true }))
      .filter((fileName) => fileName.endsWith(".png"))
      .map(
        (fileName) =>
          `/assets/pixel/${fileName.split(path.sep).join("/")}`,
      )
      .sort();

    expect(diskPaths).toEqual(registeredPaths);
  });

  it("pins sprite sheet rows and columns to the Figma export order", () => {
    expect(PIXEL_ASSET_MANIFEST.directions).toEqual([
      "up",
      "right",
      "down",
      "left",
    ]);
    expect(PIXEL_ASSET_MANIFEST.frames).toEqual([
      "idle",
      "stepA",
      "stepB",
    ]);
    expect(CAPTURE_FRAME_ORDER).toEqual([1, 2, 3, 4]);

    for (const actor of Object.values(PIXEL_ASSET_MANIFEST.actors)) {
      expect(actor.width).toBe(
        SPRITE_CELL_SIZE * PIXEL_ASSET_MANIFEST.frames.length,
      );
      expect(actor.height).toBe(
        SPRITE_CELL_SIZE * PIXEL_ASSET_MANIFEST.directions.length,
      );
    }

    expect(PIXEL_ASSET_MANIFEST.capture.width).toBe(
      SPRITE_CELL_SIZE * CAPTURE_FRAME_ORDER.length,
    );
    expect(PIXEL_ASSET_MANIFEST.capture.height).toBe(SPRITE_CELL_SIZE);
  });

  it("keeps each whole-head hood opaque-edged with a transparent center", async () => {
    const decodedVariants = await Promise.all(
      CAT_HOOD_VARIANT_ORDER.map(async (variant) => ({
        variant,
        decoded: await normalizedRgba(
          publicPath(MANIFEST.decorations.catHood[variant].path),
        ),
      })),
    );

    for (const { variant, decoded } of decodedVariants) {
      expect(decoded.width, `${variant} source width`).toBe(
        CAT_HOOD_SOURCE_WIDTH,
      );
      expect(
        requireOpaqueBounds(decoded.pixels, decoded.width, decoded.height)
          .opaquePixelCount,
        `${variant} opaque hood pixels`,
      ).toBeGreaterThan(0);
      const centerOffset =
        (Math.floor(decoded.height / 2) * decoded.width +
          Math.floor(decoded.width / 2)) *
        4;
      expect(decoded.pixels[centerOffset + 3], `${variant} center alpha`).toBe(
        0,
      );
      expect(decoded.alphaValues, `${variant} binary alpha`).toEqual([0, 255]);
      const asset = MANIFEST.decorations.catHood[variant];
      const encoded = await readFile(publicPath(asset.path));
      expect(createHash("sha256").update(encoded).digest("hex")).toBe(
        asset.encodedSha256,
      );
    }

    expect(
      new Set(
        decodedVariants.map(({ decoded }) =>
          rgbaSha256(decoded.width, decoded.height, decoded.pixels),
        ),
      ),
    ).toHaveLength(CAT_HOOD_VARIANT_ORDER.length);
  });

  it("pins the Figma-authored whole-head nine-slice contract", () => {
    expect(CAT_HOOD_FRAME_CONTRACT).toEqual({
      figmaComponentSetNodeId: "312:17877",
      sourceWidth: CAT_HOOD_SOURCE_WIDTH,
      variantNodeIds: {
        standard: "306:17888",
        tall: "310:17888",
        result: "311:17886",
      },
      application: {
        title: "standard",
        loading: "standard",
        stageSelect: "tall",
        gameClear: "tall",
        stageClear: "result",
      },
      renderMode: "single-layer-nine-slice",
      variants: CAT_HOOD_VARIANT_ORDER,
      scales: PIXEL_ASSET_SCALE_ORDER,
      assets: PIXEL_ASSET_MANIFEST.decorations.catHood,
    });
  });

  it("derives the favicon exactly from the Figma cat down/idle frame", async () => {
    const [cat, favicon] = await Promise.all([
      normalizedRgba(publicPath(PIXEL_ASSET_MANIFEST.actors.cat.path)),
      normalizedRgba(publicPath(PIXEL_ASSET_MANIFEST.favicon.path)),
    ]);
    const catDownIdle = cropRgba(
      cat,
      0,
      SPRITE_CELL_SIZE * 2,
      SPRITE_CELL_SIZE,
      SPRITE_CELL_SIZE,
    );
    const background = [255, 250, 240, 255] as const;
    const composited = Buffer.alloc(catDownIdle.length);

    for (let offset = 0; offset < catDownIdle.length; offset += 4) {
      const alpha = catDownIdle[offset + 3] / 255;

      for (let channel = 0; channel < 3; channel += 1) {
        composited[offset + channel] = Math.round(
          catDownIdle[offset + channel] * alpha
            + background[channel] * (1 - alpha),
        );
      }
      composited[offset + 3] = background[3];
    }

    expect(favicon.pixels).toEqual(composited);
  });

  it.each(ASSETS)(
    "$key exists and matches its dimensions, binary alpha and normalized RGBA hash",
    async ({ file, alphaValues }) => {
      const decoded = await normalizedRgba(publicPath(file.path));

      expect([decoded.width, decoded.height]).toEqual([
        file.width,
        file.height,
      ]);
      expect(decoded.alphaValues).toEqual(alphaValues);
      expect(
        decoded.alphaValues.every((alpha) => alpha === 0 || alpha === 255),
      ).toBe(true);
      expect(rgbaSha256(decoded.width, decoded.height, decoded.pixels)).toBe(
        file.sha256,
      );
    },
  );

  it("crops every actor frame in the canonical row and column order", async () => {
    const expectedOrder = [
      "up/idle@0,0",
      "up/stepA@32,0",
      "up/stepB@64,0",
      "right/idle@0,32",
      "right/stepA@32,32",
      "right/stepB@64,32",
      "down/idle@0,64",
      "down/stepA@32,64",
      "down/stepB@64,64",
      "left/idle@0,96",
      "left/stepA@32,96",
      "left/stepB@64,96",
    ];
    const actorInset =
      (SPRITE_CELL_SIZE - PIXEL_ASSET_MANIFEST.actorSize) / 2;

    expect(Number.isInteger(actorInset)).toBe(true);

    for (const actor of Object.values(PIXEL_ASSET_MANIFEST.actors)) {
      const decoded = await normalizedRgba(publicPath(actor.path));
      const { crops, coverage } = cropSheet(
        decoded,
        PIXEL_ASSET_MANIFEST.frames.length,
        PIXEL_ASSET_MANIFEST.directions.length,
      );

      expect(
        crops.map(
          ({ row, column, x, y }) =>
            `${PIXEL_ASSET_MANIFEST.directions[row]}/${PIXEL_ASSET_MANIFEST.frames[column]}@${x},${y}`,
        ),
      ).toEqual(expectedOrder);
      expect([...coverage].every((value) => value === 1)).toBe(true);

      for (const crop of crops) {
        expect([crop.width, crop.height]).toEqual([
          SPRITE_CELL_SIZE,
          SPRITE_CELL_SIZE,
        ]);

        const bounds = requireOpaqueBounds(
          crop.pixels,
          crop.width,
          crop.height,
        );

        expect(bounds.opaquePixelCount).toBeGreaterThan(0);
        expect(bounds.width).toBeLessThanOrEqual(
          PIXEL_ASSET_MANIFEST.actorSize,
        );
        expect(bounds.height).toBeLessThanOrEqual(
          PIXEL_ASSET_MANIFEST.actorSize,
        );
        expect(bounds.minX).toBeGreaterThanOrEqual(actorInset);
        expect(bounds.minY).toBeGreaterThanOrEqual(actorInset);
        expect(bounds.maxX).toBeLessThan(
          SPRITE_CELL_SIZE - actorInset,
        );
        expect(bounds.maxY).toBe(SPRITE_CELL_SIZE - actorInset - 1);
      }
    }
  });

  it("distinguishes matching cat and mouse frames by alpha silhouette and boundary shape", async () => {
    const [cat, mouse] = await Promise.all(
      [
        PIXEL_ASSET_MANIFEST.actors.cat,
        PIXEL_ASSET_MANIFEST.actors.mouse,
      ].map(async (actor) =>
        cropSheet(
          await normalizedRgba(publicPath(actor.path)),
          PIXEL_ASSET_MANIFEST.frames.length,
          PIXEL_ASSET_MANIFEST.directions.length,
        ),
      ),
    );

    expect(cat.crops).toHaveLength(mouse.crops.length);

    for (let index = 0; index < cat.crops.length; index += 1) {
      const catCrop = cat.crops[index];
      const mouseCrop = mouse.crops[index];
      const direction = PIXEL_ASSET_MANIFEST.directions[catCrop.row];
      const frame = PIXEL_ASSET_MANIFEST.frames[catCrop.column];
      const label = `${direction}/${frame}`;
      const catMask = opaqueMask(
        catCrop.pixels,
        catCrop.width,
        catCrop.height,
      );
      const mouseMask = opaqueMask(
        mouseCrop.pixels,
        mouseCrop.width,
        mouseCrop.height,
      );
      const silhouetteDifference = symmetricDifferenceRatio(
        catMask,
        mouseMask,
      );
      const boundaryDifference = symmetricDifferenceRatio(
        opaqueBoundaryMask(catMask, catCrop.width, catCrop.height),
        opaqueBoundaryMask(mouseMask, mouseCrop.width, mouseCrop.height),
      );

      expect(
        silhouetteDifference,
        `${label}: alpha silhouette difference ${(silhouetteDifference * 100).toFixed(1)}%`,
      ).toBeGreaterThanOrEqual(0.2);
      expect(
        boundaryDifference,
        `${label}: boundary-shape difference ${(boundaryDifference * 100).toFixed(1)}%`,
      ).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("keeps at least 95% of every actor frame boundary at 3:1 against its exact floor pixels", async () => {
    const floor = await normalizedRgba(
      publicPath(PIXEL_ASSET_MANIFEST.tiles.floor.path),
    );

    expect([floor.width, floor.height]).toEqual([
      SPRITE_CELL_SIZE,
      SPRITE_CELL_SIZE,
    ]);

    for (const [actorName, actor] of Object.entries(
      PIXEL_ASSET_MANIFEST.actors,
    )) {
      const { crops } = cropSheet(
        await normalizedRgba(publicPath(actor.path)),
        PIXEL_ASSET_MANIFEST.frames.length,
        PIXEL_ASSET_MANIFEST.directions.length,
      );

      for (const crop of crops) {
        const direction = PIXEL_ASSET_MANIFEST.directions[crop.row];
        const frame = PIXEL_ASSET_MANIFEST.frames[crop.column];
        const report = boundaryContrastAgainstFloor(
          crop.pixels,
          floor.pixels,
          crop.width,
          crop.height,
        );
        const diagnostic = [
          `${actorName}/${direction}/${frame}`,
          `${report.passingPixelCount}/${report.boundaryPixelCount}`,
          `(${(report.passingRatio * 100).toFixed(2)}%) boundary pixels pass 3:1`,
          `minimum ${report.minimumContrast.toFixed(3)}:1`,
        ].join(": ");

        expect(report.passingRatio, diagnostic).toBeGreaterThanOrEqual(0.95);
      }
    }
  });

  it("keeps all four capture crops non-empty, distinct and in strip order", async () => {
    const decoded = await normalizedRgba(
      publicPath(PIXEL_ASSET_MANIFEST.capture.path),
    );
    const { crops, coverage } = cropSheet(
      decoded,
      CAPTURE_FRAME_ORDER.length,
      1,
    );

    expect(
      crops.map(
        ({ column, x, y }) =>
          `frame-${CAPTURE_FRAME_ORDER[column]}@${x},${y}`,
      ),
    ).toEqual([
      "frame-1@0,0",
      "frame-2@32,0",
      "frame-3@64,0",
      "frame-4@96,0",
    ]);
    expect([...coverage].every((value) => value === 1)).toBe(true);

    const hashes = crops.map((crop) => {
      const bounds = requireOpaqueBounds(
        crop.pixels,
        crop.width,
        crop.height,
      );

      expect(bounds.opaquePixelCount).toBeGreaterThan(0);
      expect(bounds.width).toBeLessThanOrEqual(SPRITE_CELL_SIZE);
      expect(bounds.height).toBeLessThanOrEqual(SPRITE_CELL_SIZE);

      return cropSha256(crop.pixels);
    });

    expect(new Set(hashes)).toHaveLength(CAPTURE_FRAME_ORDER.length);
  });

  it("keeps tile, icon and heading bounds valid for their Figma canvases", async () => {
    for (const tile of Object.values(PIXEL_ASSET_MANIFEST.tiles)) {
      const decoded = await normalizedRgba(publicPath(tile.path));
      const bounds = requireOpaqueBounds(
        decoded.pixels,
        decoded.width,
        decoded.height,
      );

      expect(bounds).toEqual({
        minX: 0,
        minY: 0,
        maxX: tile.width - 1,
        maxY: tile.height - 1,
        width: tile.width,
        height: tile.height,
        opaquePixelCount: tile.width * tile.height,
      });
    }

    for (const icon of Object.values(PIXEL_ASSET_MANIFEST.icons)) {
      const decoded = await normalizedRgba(publicPath(icon.path));
      const bounds = requireOpaqueBounds(
        decoded.pixels,
        decoded.width,
        decoded.height,
      );

      expect(bounds.minX).toBeGreaterThan(0);
      expect(bounds.minY).toBeGreaterThan(0);
      expect(bounds.maxX).toBeLessThan(icon.width - 1);
      expect(bounds.maxY).toBeLessThan(icon.height - 1);
      expect(bounds.width).toBeLessThan(icon.width);
      expect(bounds.height).toBeLessThan(icon.height);
    }

    for (const heading of Object.values(PIXEL_ASSET_MANIFEST.headings)) {
      const decoded = await normalizedRgba(publicPath(heading.path));
      const bounds = requireOpaqueBounds(
        decoded.pixels,
        decoded.width,
        decoded.height,
      );

      expect(bounds.minX).toBe(0);
      expect(bounds.minY).toBe(0);
      expect(bounds.maxX).toBe(heading.width - 1);
      expect(bounds.maxY).toBe(heading.height - 1);
      expect([bounds.width, bounds.height]).toEqual([
        heading.width,
        heading.height,
      ]);
    }
  });
});
