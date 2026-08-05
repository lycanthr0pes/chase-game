import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";
import sharp from "sharp";

import { LEVELS, type ProgressV2 } from "../../lib/game";
import { encodeProgress, PROGRESS_STORAGE_KEY } from "../../lib/storage";
import {
  CAT_HOOD_FRAME_CONTRACT,
  CAT_HOOD_GEOMETRY,
  PIXEL_ASSET_MANIFEST,
  type CatHoodVariant,
} from "../../lib/visual";
import {
  CANONICAL_LEVEL_FIXTURES,
  directionsFromQa,
} from "../fixtures/canonical-levels";

type PixelProjectContract = {
  viewport: { width: 390 | 1440; height: 844 | 900 };
  dpr: 1 | 2;
  pixelScale: 1 | 2;
};

type ExpectedControlStyle = {
  backgroundColor: string;
  borderColor: string;
  borderWidth: string;
  color?: string;
};

const CLOCK_TIME = new Date("2026-08-01T10:00:00+09:00");

const COLORS = {
  actionDisabled: "rgb(234, 207, 154)",
  actionHighlight: "rgb(255, 250, 240)",
  actionPrimary: "rgb(27, 85, 201)",
  board: "rgb(221, 190, 131)",
  borderControl: "rgb(56, 49, 58)",
  borderSubtle: "rgb(180, 154, 108)",
  canvas: "rgb(248, 238, 216)",
  focus: "rgb(27, 85, 201)",
  surface: "rgb(255, 250, 240)",
  textDisabled: "rgb(56, 49, 58)",
  textOnAction: "rgb(255, 250, 240)",
  textPrimary: "rgb(37, 35, 42)",
} as const;

const EXPECTED_CAT_HOOD_CONTRACT = {
  figmaComponentSetNodeId: "312:17877",
  geometry: {
    standard: {
      slice: { top: 124, right: 72, bottom: 48, left: 76 },
      outset: { top: 124, right: 72, bottom: 48, left: 76 },
      contentInset: { top: 32, right: 0, bottom: 0, left: 0 },
    },
    tall: {
      slice: { top: 124, right: 72, bottom: 52, left: 80 },
      outset: { top: 124, right: 72, bottom: 52, left: 80 },
      contentInset: { top: 0, right: 0, bottom: 0, left: 0 },
    },
    result: {
      slice: { top: 124, right: 72, bottom: 48, left: 80 },
      outset: { top: 124, right: 72, bottom: 48, left: 80 },
      contentInset: { top: 0, right: 0, bottom: 0, left: 0 },
    },
  },
  scales: [1, 2],
} as const;
const CAT_HOOD_TRANSPARENT_SIDE_MARGIN = 16;

// Resolved through Figma MCP from the component sets named in SPEC Design Source.
// These IDs make each asserted browser pseudo-state traceable to its visual truth.
const FIGMA_STATE_VARIANTS = {
  primaryCompactFill: {
    default: "61:2947",
    hover: "61:2961",
    pressed: "61:2975",
    focus: "61:2989",
    disabled: "61:3003",
  },
  primaryStandardHug: {
    default: "61:3010",
    hover: "61:3024",
    pressed: "61:3038",
    focus: "61:3052",
    disabled: "61:3066",
  },
  primaryStandardFill: {
    default: "61:3017",
    hover: "61:3031",
    pressed: "61:3045",
    focus: "61:3059",
    disabled: "61:3073",
  },
  secondaryStandardHug: {
    default: "61:3144",
    hover: "61:3158",
    pressed: "61:3172",
    focus: "61:3186",
    disabled: "61:3200",
  },
  iconHelp: {
    default: "66:3100",
    hover: "66:3117",
    pressed: "66:3134",
    focus: "66:3151",
    disabled: "66:3168",
  },
  iconUndoDisabled: "66:2999",
  directionUp: {
    default: "67:3110",
    hover: "69:3106",
    pressed: "69:3115",
    focus: "69:3124",
    disabled: "69:3133",
  },
  stageCurrent: {
    default: "87:7428",
    hover: "87:7442",
    pressed: "87:7456",
    focus: "87:7470",
  },
  stageLocked: "87:7344",
} as const;

const PROJECTS = {
  "qa07-mobile-dpr1": {
    viewport: { width: 390, height: 844 },
    dpr: 1,
    pixelScale: 1,
  },
  "qa07-mobile-dpr2": {
    viewport: { width: 390, height: 844 },
    dpr: 2,
    pixelScale: 1,
  },
  "qa07-desktop-dpr1": {
    viewport: { width: 1440, height: 900 },
    dpr: 1,
    pixelScale: 2,
  },
  "qa07-desktop-dpr2": {
    viewport: { width: 1440, height: 900 },
    dpr: 2,
    pixelScale: 2,
  },
} as const satisfies Record<string, PixelProjectContract>;

const STAGE_SELECT_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: 3,
  completed: ["stage-01", "stage-02"],
  bestMovesByStage: {
    "stage-01": 8,
    "stage-02": 11,
  },
};

const STAGE_EIGHT_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: 8,
  completed: LEVELS.slice(0, 7).map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    LEVELS.slice(0, 7).map((level) => [level.id, level.optimalMoves]),
  ),
};

const GAME_CLEAR_PROGRESS: ProgressV2 = {
  version: 2,
  highestUnlocked: LEVELS.length,
  completed: LEVELS.map((level) => level.id),
  bestMovesByStage: Object.fromEntries(
    LEVELS.map((level) => [level.id, level.optimalMoves]),
  ),
};

function projectContract(testInfo: TestInfo): PixelProjectContract {
  const contract = (
    PROJECTS as Partial<Record<string, PixelProjectContract>>
  )[testInfo.project.name];
  if (contract === undefined) {
    throw new Error(`Unknown QA-07 project: ${testInfo.project.name}.`);
  }
  return contract;
}

async function installFrozenClock(page: Page): Promise<void> {
  await page.clock.install({ time: CLOCK_TIME });
  await page.clock.pauseAt(CLOCK_TIME);
}

async function waitForPixelAssets(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const sources = new Set<string>();

    for (const image of document.images) {
      if (image.currentSrc !== "") {
        sources.add(image.currentSrc);
      }
    }
    for (const element of document.querySelectorAll("*")) {
      const backgroundImage = window.getComputedStyle(element).backgroundImage;
      for (const match of backgroundImage.matchAll(
        /url\((?:"([^"]+)"|'([^']+)'|([^'")]+))\)/g,
      )) {
        const source = match[1] ?? match[2] ?? match[3];
        if (source !== undefined) {
          sources.add(new URL(source.trim(), document.baseURI).href);
        }
      }
    }

    await Promise.all(
      Array.from(sources, async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
      }),
    );
    void document.body.offsetHeight;
  });
}

async function expectRuntimeContract(
  page: Page,
  contract: PixelProjectContract,
): Promise<void> {
  expect(page.viewportSize()).toEqual(contract.viewport);
  const runtime = await page.evaluate(() => ({
    dpr: window.devicePixelRatio,
    zoom: window.visualViewport?.scale ?? 1,
  }));
  expect(runtime).toEqual({ dpr: contract.dpr, zoom: 1 });
}

async function openTitle(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator('[data-screen="title"]')).toBeVisible();
  await waitForPixelAssets(page);
}

async function openStageOne(page: Page): Promise<void> {
  await openTitle(page);
  await page.getByRole("button", { name: "ゲームを始める" }).click();
  await expect(page.getByTestId("game-play")).toBeVisible();
  await expect(page.getByTestId("game-play")).toHaveAttribute(
    "data-presentation-phase",
    "idle",
  );
  await waitForPixelAssets(page);
}

async function seedStageSelect(page: Page): Promise<void> {
  await page.evaluate(
    ({ key, value }) => window.localStorage.setItem(key, value),
    {
      key: PROGRESS_STORAGE_KEY,
      value: encodeProgress(STAGE_SELECT_PROGRESS),
    },
  );
  await page.goto("/");
  await expect(page.locator('[data-screen="stage-select"]')).toBeVisible();
  await waitForPixelAssets(page);
}

function board(page: Page): Locator {
  return page.locator('[role="img"][data-figma-node-id="79:8318"]');
}

function directionButton(
  page: Page,
  direction: "up" | "right" | "down" | "left",
): Locator {
  const labels = {
    up: "上へ移動",
    right: "右へ移動",
    down: "下へ移動",
    left: "左へ移動",
  } as const;
  return page.getByRole("button", { name: labels[direction] });
}

type DecodedImage = {
  data: Buffer;
  width: number;
  height: number;
  channels: number;
};

async function decodeRgba(buffer: Buffer): Promise<DecodedImage> {
  const decoded = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    data: decoded.data,
    width: decoded.info.width,
    height: decoded.info.height,
    channels: decoded.info.channels,
  };
}

function nonUniformChannelCount(image: DecodedImage, blockSize: number): number {
  if (image.width % blockSize !== 0 || image.height % blockSize !== 0) {
    throw new Error(
      `Raster ${image.width}x${image.height} is not divisible by block ${blockSize}.`,
    );
  }

  let mismatches = 0;
  for (let blockY = 0; blockY < image.height; blockY += blockSize) {
    for (let blockX = 0; blockX < image.width; blockX += blockSize) {
      const reference = (blockY * image.width + blockX) * image.channels;
      for (let y = blockY; y < blockY + blockSize; y += 1) {
        for (let x = blockX; x < blockX + blockSize; x += 1) {
          const offset = (y * image.width + x) * image.channels;
          for (let channel = 0; channel < image.channels; channel += 1) {
            if (image.data[offset + channel] !== image.data[reference + channel]) {
              mismatches += 1;
            }
          }
        }
      }
    }
  }
  return mismatches;
}

function cssDeviceSampleMismatch(
  css: DecodedImage,
  device: DecodedImage,
  dpr: number,
): number {
  let mismatches = 0;
  for (let y = 0; y < css.height; y += 1) {
    for (let x = 0; x < css.width; x += 1) {
      const cssOffset = (y * css.width + x) * css.channels;
      const deviceOffset =
        (y * dpr * device.width + x * dpr) * device.channels;
      for (let channel = 0; channel < css.channels; channel += 1) {
        if (css.data[cssOffset + channel] !== device.data[deviceOffset + channel]) {
          mismatches += 1;
        }
      }
    }
  }
  return mismatches;
}

async function expectDevicePixelCrispness(
  locator: Locator,
  cssMagnification: 1 | 2,
  dpr: 1 | 2,
  label: string,
  transparentBackdrop?: string,
): Promise<void> {
  // A solid test-only backdrop keeps independently aligned pixel decoration
  // visible through PNG transparency from being counted as image resampling.
  const originalBackgroundColor =
    transparentBackdrop === undefined
      ? undefined
      : await locator.evaluate((element, backgroundColor) => {
          if (!(element instanceof HTMLElement)) {
            throw new Error("Pixel crispness target must be an HTMLElement.");
          }
          const original = element.style.backgroundColor;
          element.style.backgroundColor = backgroundColor;
          return original;
        }, transparentBackdrop);

  try {
    const box = await locator.boundingBox();
    if (box === null) {
      throw new Error(`${label} is not visible.`);
    }
    for (const [name, value] of Object.entries(box)) {
      expect(
        Number.isInteger(value),
        `${label} ${name} must be an integer`,
      ).toBe(true);
    }

    const cssBuffer = await locator.screenshot({
      animations: "disabled",
      caret: "hide",
      scale: "css",
    });
    const deviceBuffer = await locator.screenshot({
      animations: "disabled",
      caret: "hide",
      scale: "device",
    });
    const [css, device] = await Promise.all([
      decodeRgba(cssBuffer),
      decodeRgba(deviceBuffer),
    ]);

    expect(css.width, `${label} CSS screenshot width`).toBe(box.width);
    expect(css.height, `${label} CSS screenshot height`).toBe(box.height);
    expect(device.width, `${label} device screenshot width`).toBe(
      css.width * dpr,
    );
    expect(device.height, `${label} device screenshot height`).toBe(
      css.height * dpr,
    );
    expect(
      nonUniformChannelCount(css, cssMagnification),
      `${label} CSS pixels must be nearest-neighbor blocks`,
    ).toBe(0);
    expect(
      nonUniformChannelCount(device, cssMagnification * dpr),
      `${label} device pixels must be nearest-neighbor blocks`,
    ).toBe(0);
    expect(
      cssDeviceSampleMismatch(css, device, dpr),
      `${label} CSS and device rasters must have identical sampled RGBA`,
    ).toBe(0);
  } finally {
    if (originalBackgroundColor !== undefined) {
      await locator.evaluate((element, backgroundColor) => {
        if (element instanceof HTMLElement) {
          element.style.backgroundColor = backgroundColor;
        }
      }, originalBackgroundColor);
    }
  }
}

async function expectDevicePixelClip(
  page: Page,
  clip: { x: number; y: number; width: number; height: number },
  cssMagnification: 1 | 2,
  dpr: 1 | 2,
  label: string,
): Promise<void> {
  for (const [name, value] of Object.entries(clip)) {
    expect(Number.isInteger(value), `${label} ${name} must be an integer`).toBe(
      true,
    );
  }

  const cssBuffer = await page.screenshot({
    animations: "disabled",
    caret: "hide",
    clip,
    scale: "css",
  });
  const deviceBuffer = await page.screenshot({
    animations: "disabled",
    caret: "hide",
    clip,
    scale: "device",
  });
  const [css, device] = await Promise.all([
    decodeRgba(cssBuffer),
    decodeRgba(deviceBuffer),
  ]);

  expect(css.width, `${label} CSS screenshot width`).toBe(clip.width);
  expect(css.height, `${label} CSS screenshot height`).toBe(clip.height);
  expect(device.width, `${label} device screenshot width`).toBe(
    clip.width * dpr,
  );
  expect(device.height, `${label} device screenshot height`).toBe(
    clip.height * dpr,
  );
  expect(
    nonUniformChannelCount(css, cssMagnification),
    `${label} CSS pixels must be nearest-neighbor blocks`,
  ).toBe(0);
  expect(
    nonUniformChannelCount(device, cssMagnification * dpr),
    `${label} device pixels must be nearest-neighbor blocks`,
  ).toBe(0);
  expect(
    cssDeviceSampleMismatch(css, device, dpr),
    `${label} CSS and device rasters must have identical sampled RGBA`,
  ).toBe(0);
}

async function expectVisiblePixelIcons(
  page: Page,
  expectedNames: readonly string[],
  dpr: 1 | 2,
  label: string,
): Promise<void> {
  const icons = page.locator('[data-icon][aria-hidden="true"]:visible');
  const names = await icons.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-icon") ?? "").sort(),
  );
  expect(names, `${label} visible PixelIcon variants`).toEqual(
    [...expectedNames].sort(),
  );

  for (let index = 0; index < names.length; index += 1) {
    const icon = icons.nth(index);
    const name = await icon.getAttribute("data-icon");
    await expect(icon).toHaveCSS("image-rendering", "pixelated");
    await expectDevicePixelCrispness(
      icon,
      1,
      dpr,
      `${label} ${name ?? index} PixelIcon`,
    );
  }
}

async function expectIntegerBoardGeometry(page: Page): Promise<void> {
  const violations = await board(page).evaluate((root) => {
    const targets = [
      root,
      ...root.querySelectorAll<HTMLElement>(
        '[data-testid="board-terrain-layer"], [data-testid="board-feedback-layer"], [data-testid="board-actor-layer"], [data-testid="board-tile"], [data-testid="board-actor"], [data-testid="board-capture"], [data-testid="board-blocked-feedback"], [data-marker]',
      ),
    ];
    const failures: string[] = [];
    const integerPxPair = /^-?\d+px -?\d+px$/;

    targets.forEach((target, index) => {
      const rect = target.getBoundingClientRect();
      const name =
        target.getAttribute("data-testid") ??
        target.getAttribute("data-marker") ??
        target.getAttribute("data-character") ??
        `target-${index}`;
      for (const [property, value] of Object.entries({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      })) {
        if (!Number.isInteger(value)) {
          failures.push(`${name}.${property}=${value}`);
        }
      }

      const style = window.getComputedStyle(target);
      const matrix = new DOMMatrixReadOnly(style.transform);
      if (
        matrix.a !== 1 ||
        matrix.b !== 0 ||
        matrix.c !== 0 ||
        matrix.d !== 1 ||
        !Number.isInteger(matrix.e) ||
        !Number.isInteger(matrix.f)
      ) {
        failures.push(`${name}.transform=${style.transform}`);
      }
      if (
        target.matches(
          '[data-testid="board-tile"], [data-testid="board-actor"], [data-testid="board-capture"]',
        ) &&
        style.imageRendering !== "pixelated"
      ) {
        failures.push(`${name}.imageRendering=${style.imageRendering}`);
      }
      if (
        target.matches('[data-testid="board-actor"], [data-testid="board-capture"]') &&
        (!integerPxPair.test(style.backgroundSize) ||
          !integerPxPair.test(style.backgroundPosition))
      ) {
        failures.push(
          `${name}.background=${style.backgroundSize}/${style.backgroundPosition}`,
        );
      }
      if (
        target.matches('[data-testid="board-actor"]') &&
        (!/^-?\d+px$/.test(style.left) || !/^-?\d+px$/.test(style.top))
      ) {
        failures.push(`${name}.offset=${style.left}/${style.top}`);
      }
    });

    return failures;
  });

  expect(violations, "all Board geometry must stay on integer CSS pixels").toEqual(
    [],
  );
}

async function controlStyle(locator: Locator) {
  return locator.evaluate((element) => {
    const style = window.getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      borderColor: style.borderTopColor,
      borderWidth: style.borderTopWidth,
      color: style.color,
    };
  });
}

async function expectControlStyle(
  locator: Locator,
  expected: ExpectedControlStyle,
  figmaNodeId: string,
): Promise<void> {
  expect(await controlStyle(locator), `Figma variant ${figmaNodeId}`).toEqual({
    ...expected,
    color: expected.color ?? COLORS.textPrimary,
  });
  const geometry = await locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    const figmaRoot = element.getAttribute("data-figma-node-id");
    const dataDirection = element.getAttribute("data-direction");
    const dataProgress = element.getAttribute("data-progress");
    const dataVariant = element.getAttribute("data-variant");
    const dataSize = element.getAttribute("data-size");
    const dataWidth = element.getAttribute("data-width");
    const label = element.querySelector<HTMLElement>(
      ":scope > span:not([aria-hidden])",
    );
    const labelRect = label?.getBoundingClientRect();
    const labelWidth = labelRect?.width;
    const pixelIcon = element.querySelector<HTMLElement>(
      ':scope > span[data-icon][aria-hidden="true"]',
    );
    const pixelIconRect = pixelIcon?.getBoundingClientRect();
    let expectedWidth: number | undefined;
    let expectedHeight: number | undefined;

    if (dataProgress !== null) {
      expectedWidth = 144;
      expectedHeight = 104;
    } else if (dataDirection !== null) {
      expectedWidth = 48;
      expectedHeight = 48;
    } else if (figmaRoot === "66:3300") {
      expectedWidth = 44;
      expectedHeight = 44;
    } else if (dataVariant !== null) {
      expectedHeight = dataSize === "compact" ? 44 : 48;
      const parentWidth = element.parentElement?.getBoundingClientRect().width;
      expectedWidth =
        dataWidth === "fill"
          ? Math.min(240, parentWidth ?? 240)
          : labelWidth === undefined
            ? undefined
            : labelWidth + (dataSize === "compact" ? 24 : 32);
    }

    const contentGeometry =
      labelRect !== undefined && dataVariant !== null
        ? {
            actual: {
              x: labelRect.x - rect.x,
              y: labelRect.y - rect.y,
              width: labelRect.width,
              height: labelRect.height,
            },
            expected: {
              x: (rect.width - labelRect.width) / 2,
              y: (rect.height - labelRect.height) / 2,
              width: labelRect.width,
              height: labelRect.height,
            },
          }
        : pixelIconRect !== undefined && expectedWidth !== undefined && expectedHeight !== undefined
          ? {
              actual: {
                x: pixelIconRect.x - rect.x,
                y: pixelIconRect.y - rect.y,
                width: pixelIconRect.width,
                height: pixelIconRect.height,
              },
              expected: {
                x: (expectedWidth - 16) / 2,
                y: (expectedHeight - 16) / 2,
                width: 16,
                height: 16,
              },
            }
          : undefined;

    return {
      rect: {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      },
      borderRadius: style.borderRadius,
      boxSizing: style.boxSizing,
      boxShadow: style.boxShadow,
      contentGeometry,
      expectedHeight,
      expectedWidth,
      opacity: style.opacity,
    };
  });
  for (const [name, value] of Object.entries(geometry.rect)) {
    expect(
      Number.isInteger(value),
      `Figma variant ${figmaNodeId} ${name} must be integer`,
    ).toBe(true);
  }
  expect(
    geometry.expectedWidth,
    `Figma variant ${figmaNodeId} must resolve an exact width contract`,
  ).toBeDefined();
  expect(
    geometry.expectedHeight,
    `Figma variant ${figmaNodeId} must resolve an exact height contract`,
  ).toBeDefined();
  expect(geometry.rect.width, `Figma variant ${figmaNodeId} width`).toBe(
    geometry.expectedWidth,
  );
  expect(geometry.rect.height, `Figma variant ${figmaNodeId} height`).toBe(
    geometry.expectedHeight,
  );
  if (geometry.contentGeometry !== undefined) {
    expect(
      geometry.contentGeometry.actual,
      `Figma variant ${figmaNodeId} content geometry`,
    ).toEqual(geometry.contentGeometry.expected);
  }
  expect(geometry.borderRadius, `Figma variant ${figmaNodeId}`).toBe("0px");
  expect(geometry.boxSizing, `Figma variant ${figmaNodeId}`).toBe("border-box");
  expect(geometry.boxShadow, `Figma variant ${figmaNodeId}`).toBe(
    "rgb(41, 38, 46) 4px 4px 0px 0px",
  );
  expect(geometry.opacity, `Figma variant ${figmaNodeId}`).toBe("1");
}

async function expectPrimaryFocusOutline(
  locator: Locator,
  figmaNodeId: string,
): Promise<void> {
  expect(
    await locator.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return {
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
      };
    }),
    `Figma variant ${figmaNodeId} outer focus ring`,
  ).toEqual({
    outlineColor: COLORS.focus,
    outlineOffset: "0px",
    outlineStyle: "solid",
    outlineWidth: "2px",
  });
}

async function expectFocusOutlineUnclipped(
  locator: Locator,
  figmaNodeId: string,
): Promise<void> {
  const clippingAncestors = await locator.evaluate((element) => {
    const style = window.getComputedStyle(element);
    const outlineExtent =
      Number.parseFloat(style.outlineWidth) +
      Number.parseFloat(style.outlineOffset);
    const control = element.getBoundingClientRect();
    const ring = {
      bottom: control.bottom + outlineExtent,
      left: control.left - outlineExtent,
      right: control.right + outlineExtent,
      top: control.top - outlineExtent,
    };
    const clippingValues = new Set(["auto", "clip", "hidden", "scroll"]);
    const failures: string[] = [];

    for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const ancestorStyle = window.getComputedStyle(ancestor);
      const ancestorRect = ancestor.getBoundingClientRect();
      const clipsX = clippingValues.has(ancestorStyle.overflowX);
      const clipsY = clippingValues.has(ancestorStyle.overflowY);
      if (
        (clipsX && (ring.left < ancestorRect.left || ring.right > ancestorRect.right)) ||
        (clipsY && (ring.top < ancestorRect.top || ring.bottom > ancestorRect.bottom))
      ) {
        failures.push(
          `${ancestor.tagName.toLowerCase()}.${ancestor.className || "(no-class)"}`,
        );
      }
    }

    return failures;
  });

  expect(
    clippingAncestors,
    `Figma variant ${figmaNodeId} outer focus ring must remain fully visible`,
  ).toEqual([]);
}

function decorations(locator: Locator): Locator {
  return locator.locator(
    ':scope > span[aria-hidden="true"]:not([data-icon])',
  );
}

async function expectHighlight(
  locator: Locator,
  color: string,
  figmaNodeId: string,
): Promise<void> {
  const highlight = decorations(locator).first();
  await expect(highlight, `Figma hover ${figmaNodeId}`).toHaveCSS(
    "display",
    "block",
  );
  await expect(highlight).toHaveCSS("background-color", color);
  await expect(highlight).toHaveCSS("height", "2px");
  const geometry = await highlight.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const parent = element.parentElement?.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return {
      left: style.left,
      top: style.top,
      width: rect.width,
      height: rect.height,
      relativeX: parent === undefined ? Number.NaN : rect.x - parent.x,
      relativeY: parent === undefined ? Number.NaN : rect.y - parent.y,
    };
  });
  expect(geometry.left, `Figma hover ${figmaNodeId}`).toBe("3px");
  expect(geometry.top, `Figma hover ${figmaNodeId}`).toBe("2px");
  expect(geometry.height, `Figma hover ${figmaNodeId}`).toBe(2);
  expect(geometry.width, `Figma hover ${figmaNodeId}`).toBeGreaterThan(0);
  expect(Number.isInteger(geometry.width)).toBe(true);
  expect(Number.isInteger(geometry.relativeX)).toBe(true);
  expect(Number.isInteger(geometry.relativeY)).toBe(true);
  expect(geometry.relativeX, `Figma hover ${figmaNodeId}`).toBe(4);
  expect(geometry.relativeY, `Figma hover ${figmaNodeId}`).toBe(3);
  const parentWidth = await locator.evaluate(
    (element) => element.getBoundingClientRect().width,
  );
  expect(geometry.width, `Figma hover ${figmaNodeId}`).toBe(parentWidth - 8);
}

async function expectDisabledPatterns(
  locator: Locator,
  figmaNodeId: string,
): Promise<void> {
  const patterns = decorations(locator);
  await expect(patterns.nth(1), `Figma disabled ${figmaNodeId}`).toHaveCSS(
    "display",
    "block",
  );
  await expect(patterns.nth(2)).toHaveCSS("display", "block");
  await expect(patterns.nth(1)).toHaveCSS(
    "background-color",
    COLORS.borderSubtle,
  );
  await expect(patterns.nth(2)).toHaveCSS(
    "background-color",
    COLORS.borderSubtle,
  );
  const geometry = await patterns.evaluateAll((elements) =>
    elements.slice(1).map((element) => {
      const rect = element.getBoundingClientRect();
      const parent = element.parentElement?.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return {
        left: style.left,
        top: style.top,
        right: style.right,
        bottom: style.bottom,
        width: rect.width,
        height: rect.height,
        relativeX: parent === undefined ? Number.NaN : rect.x - parent.x,
        relativeY: parent === undefined ? Number.NaN : rect.y - parent.y,
      };
    }),
  );
  expect(geometry).toHaveLength(2);
  expect(geometry[0]).toMatchObject({
    left: "3px",
    top: "3px",
    width: 4,
    height: 4,
  });
  for (const [index, pattern] of geometry.entries()) {
    expect(pattern.width, `disabled pattern ${index + 1} width`).toBe(4);
    expect(pattern.height, `disabled pattern ${index + 1} height`).toBe(4);
    expect(Number.isInteger(pattern.relativeX)).toBe(true);
    expect(Number.isInteger(pattern.relativeY)).toBe(true);
  }
  const parentBox = await locator.boundingBox();
  if (parentBox === null) {
    throw new Error(`Disabled Figma variant ${figmaNodeId} is not visible.`);
  }
  expect(geometry[0]).toMatchObject({ relativeX: 4, relativeY: 4 });
  const isStageCard = (await locator.getAttribute("data-progress")) !== null;
  if (isStageCard) {
    expect(geometry[1]).toMatchObject({ left: "135px", top: "95px" });
    expect(geometry[1]).toMatchObject({ relativeX: 136, relativeY: 96 });
  } else {
    expect(geometry[1]).toMatchObject({ right: "3px", bottom: "3px" });
    expect(geometry[1]).toMatchObject({
      relativeX: parentBox.width - 8,
      relativeY: parentBox.height - 8,
    });
  }
}

async function expectStageContentOffset(
  locator: Locator,
  left: string,
  top: string,
  relativeX: number,
  relativeY: number,
  figmaNodeId: string,
): Promise<void> {
  const content = locator.locator(":scope > span:not([aria-hidden])").first();
  await expect(content, `Figma StageCard ${figmaNodeId}`).toHaveCSS("left", left);
  await expect(content).toHaveCSS("top", top);
  const geometry = await content.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const parent = element.parentElement?.getBoundingClientRect();
    return {
      x: parent === undefined ? Number.NaN : rect.x - parent.x,
      y: parent === undefined ? Number.NaN : rect.y - parent.y,
      width: rect.width,
      height: rect.height,
    };
  });
  expect(geometry, `Figma StageCard ${figmaNodeId} content geometry`).toEqual({
    x: relativeX,
    y: relativeY,
    width: 136,
    height: 80,
  });
}

async function holdPressedWithoutClick(
  page: Page,
  locator: Locator,
  expected: ExpectedControlStyle,
  figmaNodeId: string,
  during?: () => Promise<void>,
): Promise<void> {
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error(`Pressed target ${figmaNodeId} is not visible.`);
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  try {
    await expectControlStyle(locator, expected, figmaNodeId);
    await during?.();
  } finally {
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
}

async function blurActiveElement(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });
  await page.mouse.move(0, 0);
}

async function expectFloorCenteredPixelImage(
  image: Locator,
  panel: Locator,
  label: string,
): Promise<void> {
  const [imageBox, panelBox] = await Promise.all([
    image.boundingBox(),
    panel.boundingBox(),
  ]);
  if (imageBox === null || panelBox === null) {
    throw new Error(`${label} alignment targets are not visible.`);
  }
  expect(Number.isInteger(imageBox.x), `${label} x must be integer`).toBe(true);
  expect(imageBox.x, `${label} must use Figma floor-centering`).toBe(
    Math.floor(panelBox.x + (panelBox.width - imageBox.width) / 2),
  );
}

async function expectIntegerBoundingBox(
  locator: Locator,
  label: string,
): Promise<void> {
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error(`${label} is not visible.`);
  }
  for (const [name, value] of Object.entries(box)) {
    expect(Number.isInteger(value), `${label} ${name} must be integer`).toBe(
      true,
    );
  }
}

async function expectEvenIntegerBoundingBox(
  locator: Locator,
  label: string,
): Promise<void> {
  await expectIntegerBoundingBox(locator, label);
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error(`${label} is not visible.`);
  }
  expect(box.width % 2, `${label} width must be even`).toBe(0);
}

async function expectFullFrameCatHood(
  host: Locator,
  scale: 1 | 2,
  label: string,
  variant: CatHoodVariant,
): Promise<void> {
  const asset = PIXEL_ASSET_MANIFEST.decorations.catHood[variant];
  const decor = host.locator('[data-cat-hood-decor="true"]');
  await expect(decor, `${label} cat hood`).toHaveCount(1);
  await expect(decor, `${label} cat hood`).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await expect(decor, `${label} cat hood`).toHaveAttribute(
    "data-scale",
    String(scale),
  );
  await expect(decor, `${label} cat hood`).toHaveAttribute(
    "data-variant",
    variant,
  );
  await expect(decor, `${label} Figma source`).toHaveAttribute(
    "data-figma-node-id",
    asset.figmaNodeId,
  );
  await expect(decor, `${label} nine-slice`).toHaveAttribute(
    "data-nine-slice",
    `${asset.slice.top} ${asset.slice.right} ${asset.slice.bottom} ${asset.slice.left}`,
  );
  await expect(decor, `${label} outset`).toHaveAttribute(
    "data-outset",
    `${asset.outset.top} ${asset.outset.right} ${asset.outset.bottom} ${asset.outset.left}`,
  );

  const geometry = await decor.evaluate((root) => {
    const rect = (element: Element) => {
      const bounds = element.getBoundingClientRect();
      return {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        right: bounds.right,
        bottom: bounds.bottom,
      };
    };
    const style = window.getComputedStyle(root);
    const panel = root.parentElement;
    if (panel === null) {
      throw new Error("Cat hood is missing its host panel.");
    }

    return {
      viewportWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      root: rect(root),
      panel: rect(panel),
      childElementCount: root.childElementCount,
      style: {
        borderTopWidth: Number.parseFloat(style.borderTopWidth),
        borderRightWidth: Number.parseFloat(style.borderRightWidth),
        borderBottomWidth: Number.parseFloat(style.borderBottomWidth),
        borderLeftWidth: Number.parseFloat(style.borderLeftWidth),
        borderImageSource: style.borderImageSource,
        imageRendering: style.imageRendering,
        transform: style.transform,
      },
    };
  });

  expect(geometry.scrollWidth, `${label} must not create horizontal scroll`).toBe(
    geometry.viewportWidth,
  );
  expect(CAT_HOOD_FRAME_CONTRACT).toMatchObject({
    figmaComponentSetNodeId:
      EXPECTED_CAT_HOOD_CONTRACT.figmaComponentSetNodeId,
    scales: EXPECTED_CAT_HOOD_CONTRACT.scales,
  });
  expect(CAT_HOOD_FRAME_CONTRACT.assets[variant]).toEqual(asset);
  expect(CAT_HOOD_GEOMETRY).toEqual(EXPECTED_CAT_HOOD_CONTRACT.geometry);
  expect(EXPECTED_CAT_HOOD_CONTRACT.scales).toContain(scale);
  expect(geometry.childElementCount, `${label} coherent image only`).toBe(0);
  expect(geometry.style.borderImageSource, `${label} PNG source`).toContain(
    asset.path,
  );
  expect(geometry.style.imageRendering, `${label} pixel rendering`).toBe(
    "pixelated",
  );
  expect(geometry.style.transform, `${label} must not transform`).toBe("none");

  const compactSideOutset = geometry.viewportWidth <= 359 ? 64 : null;
  const actualOutset = {
    top: asset.outset.top * scale,
    right: (compactSideOutset ?? asset.outset.right) * scale,
    bottom: asset.outset.bottom * scale,
    left: (compactSideOutset ?? asset.outset.left) * scale,
  };
  const overlap = variant === "result" ? 4 * scale : 0;
  expect(geometry.style).toMatchObject({
    borderTopWidth: actualOutset.top,
    borderRightWidth: actualOutset.right,
    borderBottomWidth: actualOutset.bottom,
    borderLeftWidth: actualOutset.left,
  });

  expect(geometry.root, `${label} hood wraps host`).toEqual({
    x: geometry.panel.x - actualOutset.left + overlap,
    y: geometry.panel.y - actualOutset.top + overlap,
    width:
      geometry.panel.width + actualOutset.left + actualOutset.right - 2 * overlap,
    height:
      geometry.panel.height + actualOutset.top + actualOutset.bottom - 2 * overlap,
    right: geometry.panel.right + actualOutset.right - overlap,
    bottom: geometry.panel.bottom + actualOutset.bottom - overlap,
  });
  const transparentOpening = {
    x: geometry.root.x + actualOutset.left,
    y: geometry.root.y + actualOutset.top,
    width: geometry.root.width - actualOutset.left - actualOutset.right,
    height: geometry.root.height - actualOutset.top - actualOutset.bottom,
    right: geometry.root.right - actualOutset.right,
    bottom: geometry.root.bottom - actualOutset.bottom,
  };
  expect(transparentOpening, `${label} transparent opening`).toEqual({
    x: geometry.panel.x + overlap,
    y: geometry.panel.y + overlap,
    width: geometry.panel.width - 2 * overlap,
    height: geometry.panel.height - 2 * overlap,
    right: geometry.panel.right - overlap,
    bottom: geometry.panel.bottom - overlap,
  });
  expect(
    geometry.root.x + CAT_HOOD_TRANSPARENT_SIDE_MARGIN * scale,
    `${label} opaque art left viewport containment`,
  ).toBeGreaterThanOrEqual(0);
  expect(
    geometry.root.right - CAT_HOOD_TRANSPARENT_SIDE_MARGIN * scale,
    `${label} opaque art right viewport containment`,
  ).toBeLessThanOrEqual(geometry.viewportWidth);

  for (const [name, value] of Object.entries({
    ...geometry.root,
    ...Object.fromEntries(
      Object.entries(geometry.panel).map(([key, value]) => [
        `panel-${key}`,
        value,
      ]),
    ),
    ...actualOutset,
  })) {
    expect(
      Number.isInteger(value),
      `${label} ${name} must be an integer CSS pixel`,
    ).toBe(true);
  }
}

async function expectScaleOneHeadingAtViewport(
  page: Page,
  headingRoot: Locator,
  panel: Locator,
  viewport: { width: number; height: number },
  dpr: 1 | 2,
  label: string,
  transparentBackdrop?: string,
): Promise<void> {
  await page.setViewportSize(viewport);
  await expect(headingRoot).toHaveAttribute("data-scale", "1");
  await waitForPixelAssets(page);
  await blurActiveElement(page);
  const image = headingRoot.locator("img");
  await expectDevicePixelCrispness(
    image,
    1,
    dpr,
    label,
    transparentBackdrop,
  );
  await expectFloorCenteredPixelImage(image, panel, label);
}

async function expectRoundedHeavyInnerFrame(
  host: Locator,
  label: string,
): Promise<void> {
  const innerFrame = host
    .locator('[data-cat-hood-decor="true"] + div')
    .first();

  await expect(innerFrame, `${label} inner frame`).toBeVisible();
  for (const side of ["top", "right", "bottom", "left"] as const) {
    await expect(innerFrame, `${label} ${side} border width`).toHaveCSS(
      `border-${side}-width`,
      "4px",
    );
    await expect(innerFrame, `${label} ${side} border style`).toHaveCSS(
      `border-${side}-style`,
      "solid",
    );
    await expect(innerFrame, `${label} ${side} border color`).toHaveCSS(
      `border-${side}-color`,
      COLORS.borderControl,
    );
  }
  for (const corner of [
    "top-left",
    "top-right",
    "bottom-right",
    "bottom-left",
  ] as const) {
    await expect(innerFrame, `${label} ${corner} radius`).toHaveCSS(
      `border-${corner}-radius`,
      "16px",
    );
  }
}

test.describe("QA-07 DPR and exact pixel-state acceptance", () => {
  test("full-frame cat hood wraps decorated states and stays off Play and Help", async ({
    page,
  }, testInfo) => {
    const contract = projectContract(testInfo);
    const loadingPage = await page.context().newPage();
    try {
      await loadingPage.setViewportSize(contract.viewport);
      await loadingPage.route("**/*", (route) =>
        route.request().resourceType() === "script"
          ? route.abort()
          : route.continue(),
      );
      await loadingPage.goto("/", { waitUntil: "domcontentloaded" });
      const loadingScreen = loadingPage.locator('[data-screen="loading"]');
      await expect(loadingScreen).toBeVisible();
      await waitForPixelAssets(loadingPage);
      await expectFullFrameCatHood(
        loadingScreen,
        1,
        "loading",
        "standard",
      );
    } finally {
      await loadingPage.close();
    }

    await installFrozenClock(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTitle(page);
    await expectRuntimeContract(page, contract);
    await expectFullFrameCatHood(
      page.locator('[data-screen="title"]'),
      contract.pixelScale,
      "title",
      "standard",
    );
    await expectRoundedHeavyInnerFrame(
      page.locator('[data-screen="title"]'),
      "title",
    );

    await page.getByRole("button", { name: "ゲームを始める" }).click();
    const play = page.getByTestId("game-play");
    await expect(play).toBeVisible();
    await expect(
      play.locator('[data-cat-hood-decor="true"]'),
      "Play must not use the mascot hood",
    ).toHaveCount(0);

    await page.getByRole("button", { name: "遊び方を開く" }).click();
    const helpDialog = page.getByRole("dialog", { name: "あそびかた" });
    await expect(helpDialog).toBeVisible();
    await expect(
      page.locator('[data-cat-hood-decor="true"]'),
      "Play Help state must remain undecorated",
    ).toHaveCount(0);
    await helpDialog.getByRole("button", { name: "閉じる" }).click();
    await expect(helpDialog).toBeHidden();

    for (const direction of directionsFromQa(
      CANONICAL_LEVEL_FIXTURES[0].qaInput,
    )) {
      await directionButton(page, direction).click();
    }
    const stageClearDialog = page.getByRole("dialog", {
      name: "ステージクリア",
    });
    await expect(stageClearDialog).toBeVisible();
    await expectFullFrameCatHood(
      stageClearDialog,
      contract.pixelScale,
      "stage-clear",
      "result",
    );
    await expectRoundedHeavyInnerFrame(stageClearDialog, "stage-clear");
    await expect(
      play.locator('[data-cat-hood-decor="true"]'),
      "captured Play must remain undecorated below the result dialog",
    ).toHaveCount(0);

    await stageClearDialog
      .getByRole("button", { name: "ステージ選択" })
      .click();
    const stageSelectScreen = page.locator('[data-screen="stage-select"]');
    await expect(stageSelectScreen).toBeVisible();
    await expectFullFrameCatHood(
      stageSelectScreen,
      contract.pixelScale,
      "stage-select",
      "tall",
    );
    await expectRoundedHeavyInnerFrame(stageSelectScreen, "stage-select");

    await page.evaluate(
      ({ key, value }) => window.localStorage.setItem(key, value),
      {
        key: PROGRESS_STORAGE_KEY,
        value: encodeProgress(GAME_CLEAR_PROGRESS),
      },
    );
    await page.goto("/");
    const gameClearScreen = page.locator('[data-screen="game-clear"]');
    await expect(gameClearScreen).toBeVisible();
    await waitForPixelAssets(page);
    await expectFullFrameCatHood(
      gameClearScreen,
      contract.pixelScale,
      "game-clear",
      "tall",
    );
    await expectRoundedHeavyInnerFrame(gameClearScreen, "game-clear");
  });

  test("ready and 40ms movement steps use uniform device-pixel blocks", async ({
    page,
  }, testInfo) => {
    const contract = projectContract(testInfo);
    const loadingPage = await page.context().newPage();
    try {
      await loadingPage.setViewportSize({ width: 390, height: 844 });
      await loadingPage.route("**/*", (route) =>
        route.request().resourceType() === "script"
          ? route.abort()
          : route.continue(),
      );
      await loadingPage.goto("/", { waitUntil: "domcontentloaded" });
      await expect(loadingPage.locator('[data-screen="loading"]')).toBeVisible();
      const loadingHeading = loadingPage.locator('h1[data-heading="title"]');
      const loadingPanel = loadingPage
        .locator('[data-screen="loading"] > div')
        .first();
      for (const viewport of [
        { width: 390, height: 844 },
        { width: 375, height: 844 },
        { width: 393, height: 844 },
        { width: 844, height: 390 },
      ]) {
        await expectScaleOneHeadingAtViewport(
          loadingPage,
          loadingHeading,
          loadingPanel,
          viewport,
          contract.dpr,
          `${viewport.width}x${viewport.height} loading PixelHeading`,
        );
        await expectIntegerBoundingBox(
          loadingPage.locator('[data-figma-node-id="88:7306"]'),
          `${viewport.width}x${viewport.height} loading StatusBanner`,
        );
        await expectEvenIntegerBoundingBox(
          loadingPanel,
          `${viewport.width}x${viewport.height} loading Panel`,
        );
      }
    } finally {
      await loadingPage.close();
    }

    await installFrozenClock(page);
    await openTitle(page);
    await expectRuntimeContract(page, contract);
    await blurActiveElement(page);

    const heading = page.locator('h1[data-heading="title"] img');
    const titlePanel = page.locator('[data-screen="title"] > div').first();
    await expect(heading).toHaveCSS("image-rendering", "pixelated");
    await expectDevicePixelCrispness(
      heading,
      contract.pixelScale,
      contract.dpr,
      "title PixelHeading",
      COLORS.surface,
    );
    await expectFloorCenteredPixelImage(heading, titlePanel, "title PixelHeading");

    const illustration = page.locator(
      `[data-screen="title"] [data-figma-node-id="${contract.pixelScale === 1 ? "111:756" : "110:312"}"]`,
    );
    await expect(illustration).toHaveAttribute(
      "data-scale",
      String(contract.pixelScale),
    );
    await expect(illustration).toHaveCSS("image-rendering", "pixelated");
    await expectDevicePixelCrispness(
      illustration,
      contract.pixelScale,
      contract.dpr,
      "title chase illustration",
    );

    await page.getByRole("button", { name: "遊び方" }).click();
    const helpDialog = page.getByRole("dialog", { name: "あそびかた" });
    await expect(helpDialog).toBeVisible();
    await waitForPixelAssets(page);
    await expectDevicePixelCrispness(
      helpDialog.locator('h2[data-heading="help"] img'),
      1,
      contract.dpr,
      "help PixelHeading",
    );
    const helpScrim = page.getByTestId("modal-scrim");
    await expect(helpScrim).toHaveCSS("background-size", "4px 4px");
    await expect(helpScrim).toHaveCSS("image-rendering", "pixelated");
    await expectDevicePixelClip(
      page,
      { x: 0, y: 0, width: 16, height: 16 },
      1,
      contract.dpr,
      "help Scrim",
    );
    await expectVisiblePixelIcons(
      page,
      ["close", "up", "right", "down", "left"],
      contract.dpr,
      "help",
    );
    await helpDialog.getByRole("button", { name: "閉じる" }).click();
    await expect(helpDialog).toBeHidden();

    await page.setViewportSize({ width: 700, height: 1024 });
    const responsiveHeadingRoot = page.locator('h1[data-heading="title"]');
    await expect(responsiveHeadingRoot).toHaveAttribute("data-scale", "2");
    await waitForPixelAssets(page);
    await blurActiveElement(page);
    const responsiveHeading = responsiveHeadingRoot.locator("img");
    await expectDevicePixelCrispness(
      responsiveHeading,
      2,
      contract.dpr,
      "700px responsive title PixelHeading",
      COLORS.surface,
    );
    await expectFloorCenteredPixelImage(
      responsiveHeading,
      titlePanel,
      "700px PixelScale 2 title",
    );

    await page.setViewportSize({ width: 844, height: 390 });
    await expect(responsiveHeadingRoot).toHaveAttribute("data-scale", "1");
    await waitForPixelAssets(page);
    await blurActiveElement(page);
    await expectDevicePixelCrispness(
      responsiveHeading,
      1,
      contract.dpr,
      "844x390 title PixelHeading",
      COLORS.surface,
    );
    await expectFloorCenteredPixelImage(
      responsiveHeading,
      titlePanel,
      "844x390 title PixelHeading",
    );
    for (const viewport of [
      { width: 375, height: 844 },
      { width: 393, height: 844 },
    ]) {
      await expectScaleOneHeadingAtViewport(
        page,
        responsiveHeadingRoot,
        titlePanel,
        viewport,
        contract.dpr,
        `${viewport.width}x${viewport.height} title PixelHeading`,
        COLORS.surface,
      );
      const oddIllustration = page.locator(
        '[data-screen="title"] [data-figma-node-id="111:756"]',
      );
      await expectDevicePixelCrispness(
        oddIllustration,
        1,
        contract.dpr,
        `${viewport.width}x${viewport.height} title illustration`,
      );
      await expectFloorCenteredPixelImage(
        oddIllustration,
        titlePanel,
        `${viewport.width}x${viewport.height} title illustration`,
      );
      await expectControlStyle(
        page.getByRole("button", { name: "ゲームを始める" }),
        {
          backgroundColor: COLORS.actionPrimary,
          borderColor: COLORS.borderControl,
          borderWidth: "1px",
          color: COLORS.textOnAction,
        },
        FIGMA_STATE_VARIANTS.primaryStandardHug.default,
      );
      await expectControlStyle(
        page.getByRole("button", { name: "遊び方" }),
        {
          backgroundColor: COLORS.surface,
          borderColor: COLORS.borderControl,
          borderWidth: "1px",
        },
        FIGMA_STATE_VARIANTS.secondaryStandardHug.default,
      );
      await expectEvenIntegerBoundingBox(
        titlePanel,
        `${viewport.width}x${viewport.height} title Panel`,
      );
    }
    await page.getByRole("button", { name: "遊び方" }).click();
    await expect(helpDialog).toBeVisible();
    await waitForPixelAssets(page);
    await expectIntegerBoundingBox(helpDialog, "393x844 Help dialog");
    await expectDevicePixelCrispness(
      helpDialog.locator('h2[data-heading="help"] img'),
      1,
      contract.dpr,
      "393x844 help PixelHeading",
    );
    await expectVisiblePixelIcons(
      page,
      ["close", "up", "right", "down", "left"],
      contract.dpr,
      "393x844 help",
    );
    await helpDialog.getByRole("button", { name: "閉じる" }).click();
    await expect(helpDialog).toBeHidden();
    await page.setViewportSize(contract.viewport);
    await expect(responsiveHeadingRoot).toHaveAttribute(
      "data-scale",
      String(contract.pixelScale),
    );

    await page.getByRole("button", { name: "ゲームを始める" }).click();
    const play = page.getByTestId("game-play");
    await expect(play).toHaveAttribute(
      "data-pixel-scale",
      String(contract.pixelScale),
    );
    await expect(board(page)).toHaveAttribute(
      "data-cell-size",
      String(32 * contract.pixelScale),
    );
    await expectIntegerBoardGeometry(page);
    await expectDevicePixelCrispness(
      board(page),
      contract.pixelScale,
      contract.dpr,
      "ready Board",
    );

    await expectVisiblePixelIcons(
      page,
      ["undo", "restart", "help", "close", "up", "right", "down", "left"],
      contract.dpr,
      "play controls",
    );

    await directionButton(page, "right").click();
    await expect(play).toHaveAttribute("data-presentation-phase", "actorsMove");
    const cat = page.locator('[data-testid="board-actor"][data-character="cat"]');
    const mouse = page.locator('[data-testid="board-actor"][data-character="mouse"]');

    for (const jump of [0, 1, 2, 3] as const) {
      if (jump > 0) {
        await page.clock.runFor(40);
      }
      await expect(cat).toHaveCSS("left", `${jump * 8 * contract.pixelScale}px`);
      await expect(mouse).toHaveCSS("left", `${jump * 8 * contract.pixelScale}px`);
      await expectIntegerBoardGeometry(page);
      await expectDevicePixelCrispness(
        board(page),
        contract.pixelScale,
        contract.dpr,
        `simultaneous movement jump ${jump}`,
      );
    }

    await page.clock.runFor(40);
    await expect(play).toHaveAttribute("data-presentation-phase", "idle");
    await expect(cat).toHaveCSS("left", "0px");
    await expect(mouse).toHaveCSS("top", "0px");
    await expectIntegerBoardGeometry(page);
    await expectDevicePixelCrispness(
      board(page),
      contract.pixelScale,
      contract.dpr,
      "160ms simultaneous movement completion",
    );

  });

  test("blocked brackets and captured frame four stay crisp", async ({ page }, testInfo) => {
    const contract = projectContract(testInfo);
    await installFrozenClock(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openStageOne(page);
    await expectRuntimeContract(page, contract);

    await directionButton(page, "left").click();
    await expect(page.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "blocked",
    );
    const feedback = page.getByTestId("board-blocked-feedback");
    await expect(feedback).toHaveAttribute("data-figma-node-id", "74:3311");
    await expect(feedback.locator("[data-marker]")).toHaveCount(8);
    await expectIntegerBoardGeometry(page);
    await expectDevicePixelCrispness(
      board(page),
      contract.pixelScale,
      contract.dpr,
      "blocked Board",
    );

    for (const direction of directionsFromQa(CANONICAL_LEVEL_FIXTURES[0].qaInput)) {
      await directionButton(page, direction).click();
    }
    await expect(page.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "captured",
    );
    await expect(board(page)).toHaveAttribute("data-state", "captured");
    const capture = page.getByTestId("board-capture");
    await expect(capture).toHaveCSS(
      "background-position",
      `${-96 * contract.pixelScale}px 0px`,
    );
    await expect(capture).toHaveCSS("image-rendering", "pixelated");
    const stageClearDialog = page.getByRole("dialog", {
      name: "ステージクリア",
    });
    await expect(stageClearDialog).toBeVisible();
    const nextStageButton = stageClearDialog.getByRole("button", {
      name: "次のステージ",
    });
    await expect(nextStageButton).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(nextStageButton).toBeFocused();
    await expectPrimaryFocusOutline(
      nextStageButton,
      FIGMA_STATE_VARIANTS.primaryStandardFill.focus,
    );
    await expectFocusOutlineUnclipped(
      nextStageButton,
      FIGMA_STATE_VARIANTS.primaryStandardFill.focus,
    );
    await waitForPixelAssets(page);
    await expectDevicePixelCrispness(
      stageClearDialog.locator('h2[data-heading="stage-clear"] img'),
      1,
      contract.dpr,
      "stage-clear PixelHeading",
    );
    const stageClearScrim = page.getByTestId("modal-scrim");
    await expect(stageClearScrim).toHaveCSS("background-size", "4px 4px");
    await expect(stageClearScrim).toHaveCSS(
      "image-rendering",
      "pixelated",
    );
    await expectDevicePixelClip(
      page,
      { x: 0, y: 0, width: 16, height: 16 },
      1,
      contract.dpr,
      "stage-clear Scrim",
    );

    await page.addStyleTag({
      content:
        '[data-testid="modal-scrim"], [role="dialog"] { visibility: hidden !important; }',
    });
    await expectIntegerBoardGeometry(page);
    await expectDevicePixelCrispness(
      board(page),
      contract.pixelScale,
      contract.dpr,
      "captured Board",
    );
    await expectDevicePixelCrispness(
      capture,
      contract.pixelScale,
      contract.dpr,
      "capture frame four",
    );
  });

  test("Figma hover, pressed, focus, disabled and locked variants render in Chromium", async ({
    page,
  }, testInfo) => {
    const contract = projectContract(testInfo);
    await installFrozenClock(page);
    await openTitle(page);
    await expectRuntimeContract(page, contract);

    const primary = page.getByRole("button", { name: "ゲームを始める" });
    const secondary = page.getByRole("button", { name: "遊び方" });
    await expect(primary).toHaveAttribute("data-figma-node-id", "61:3080");
    await expect(secondary).toHaveAttribute("data-figma-node-id", "61:3214");
    await expectControlStyle(
      primary,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
        color: COLORS.textOnAction,
      },
      FIGMA_STATE_VARIANTS.primaryStandardHug.default,
    );
    await primary.hover();
    await expectControlStyle(
      primary,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
        color: COLORS.textOnAction,
      },
      FIGMA_STATE_VARIANTS.primaryStandardHug.hover,
    );
    await expectHighlight(
      primary,
      COLORS.actionHighlight,
      FIGMA_STATE_VARIANTS.primaryStandardHug.hover,
    );
    await holdPressedWithoutClick(
      page,
      primary,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.borderControl,
        borderWidth: "4px",
        color: COLORS.textOnAction,
      },
      FIGMA_STATE_VARIANTS.primaryStandardHug.pressed,
    );

    await expectControlStyle(
      secondary,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.secondaryStandardHug.default,
    );
    await secondary.hover();
    await expectControlStyle(
      secondary,
      {
        backgroundColor: COLORS.canvas,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.secondaryStandardHug.hover,
    );
    await expectHighlight(
      secondary,
      COLORS.actionPrimary,
      FIGMA_STATE_VARIANTS.secondaryStandardHug.hover,
    );
    await holdPressedWithoutClick(
      page,
      secondary,
      {
        backgroundColor: COLORS.board,
        borderColor: COLORS.borderControl,
        borderWidth: "4px",
      },
      FIGMA_STATE_VARIANTS.secondaryStandardHug.pressed,
    );

    await page.locator('h1[data-heading="title"]').focus();
    await page.keyboard.press("Tab");
    await expect(primary).toBeFocused();
    await expectControlStyle(
      primary,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.actionHighlight,
        borderWidth: "2px",
        color: COLORS.textOnAction,
      },
      FIGMA_STATE_VARIANTS.primaryStandardHug.focus,
    );
    await expectPrimaryFocusOutline(
      primary,
      FIGMA_STATE_VARIANTS.primaryStandardHug.focus,
    );
    await page.keyboard.press("Tab");
    await expect(secondary).toBeFocused();
    await expectControlStyle(
      secondary,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.focus,
        borderWidth: "2px",
      },
      FIGMA_STATE_VARIANTS.secondaryStandardHug.focus,
    );

    await primary.evaluate((element) => element.setAttribute("disabled", ""));
    await expect(primary).toBeDisabled();
    await expectControlStyle(
      primary,
      {
        backgroundColor: COLORS.actionDisabled,
        borderColor: COLORS.borderSubtle,
        borderWidth: "1px",
        color: COLORS.textDisabled,
      },
      FIGMA_STATE_VARIANTS.primaryStandardHug.disabled,
    );
    await expectDisabledPatterns(
      primary,
      FIGMA_STATE_VARIANTS.primaryStandardHug.disabled,
    );
    await primary.evaluate((element) => element.removeAttribute("disabled"));
    await secondary.evaluate((element) => element.setAttribute("disabled", ""));
    await expect(secondary).toBeDisabled();
    await expectControlStyle(
      secondary,
      {
        backgroundColor: COLORS.actionDisabled,
        borderColor: COLORS.borderSubtle,
        borderWidth: "1px",
        color: COLORS.textDisabled,
      },
      FIGMA_STATE_VARIANTS.secondaryStandardHug.disabled,
    );
    await expectDisabledPatterns(
      secondary,
      FIGMA_STATE_VARIANTS.secondaryStandardHug.disabled,
    );
    await secondary.evaluate((element) => element.removeAttribute("disabled"));

    await primary.click();
    const play = page.getByTestId("game-play");
    const undo = page.getByRole("button", { name: "1手戻す" });
    const help = page.getByRole("button", { name: "遊び方を開く" });
    const up = directionButton(page, "up");
    await expect(undo).toBeDisabled();
    await expect(undo).toHaveAttribute("data-figma-node-id", "66:3300");
    await expectControlStyle(
      undo,
      {
        backgroundColor: COLORS.actionDisabled,
        borderColor: COLORS.borderSubtle,
        borderWidth: "1px",
        color: COLORS.textDisabled,
      },
      FIGMA_STATE_VARIANTS.iconUndoDisabled,
    );
    await expectDisabledPatterns(undo, FIGMA_STATE_VARIANTS.iconUndoDisabled);

    await expectControlStyle(
      help,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.iconHelp.default,
    );
    await help.hover();
    await expectControlStyle(
      help,
      {
        backgroundColor: COLORS.canvas,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.iconHelp.hover,
    );
    await expectHighlight(
      help,
      COLORS.actionPrimary,
      FIGMA_STATE_VARIANTS.iconHelp.hover,
    );
    await holdPressedWithoutClick(
      page,
      help,
      {
        backgroundColor: COLORS.board,
        borderColor: COLORS.borderControl,
        borderWidth: "4px",
      },
      FIGMA_STATE_VARIANTS.iconHelp.pressed,
    );

    await expect(up).toHaveAttribute("data-figma-node-id", "69:3277");
    await expectControlStyle(
      up,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.directionUp.default,
    );
    await up.hover();
    await expectControlStyle(
      up,
      {
        backgroundColor: COLORS.canvas,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.directionUp.hover,
    );
    await expectHighlight(
      up,
      COLORS.actionPrimary,
      FIGMA_STATE_VARIANTS.directionUp.hover,
    );
    await holdPressedWithoutClick(
      page,
      up,
      {
        backgroundColor: COLORS.board,
        borderColor: COLORS.borderControl,
        borderWidth: "4px",
      },
      FIGMA_STATE_VARIANTS.directionUp.pressed,
    );

    await blurActiveElement(page);
    await page.keyboard.press("Tab");
    await help.focus();
    await expectControlStyle(
      help,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.focus,
        borderWidth: "2px",
      },
      FIGMA_STATE_VARIANTS.iconHelp.focus,
    );
    await up.focus();
    await expectControlStyle(
      up,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.focus,
        borderWidth: "2px",
      },
      FIGMA_STATE_VARIANTS.directionUp.focus,
    );
    await help.evaluate((element) => element.setAttribute("disabled", ""));
    await expect(help).toBeDisabled();
    await expectControlStyle(
      help,
      {
        backgroundColor: COLORS.actionDisabled,
        borderColor: COLORS.borderSubtle,
        borderWidth: "1px",
        color: COLORS.textDisabled,
      },
      FIGMA_STATE_VARIANTS.iconHelp.disabled,
    );
    await expectDisabledPatterns(help, FIGMA_STATE_VARIANTS.iconHelp.disabled);
    await help.evaluate((element) => element.removeAttribute("disabled"));

    await directionButton(page, "right").click();
    await expect(play).toHaveAttribute("data-input-locked", "true");
    await expect(board(page)).toHaveAttribute("data-state", "locked");
    await expect(board(page)).toHaveAttribute("aria-busy", "true");
    await expect(up).toBeDisabled();
    await expectControlStyle(
      up,
      {
        backgroundColor: COLORS.actionDisabled,
        borderColor: COLORS.borderSubtle,
        borderWidth: "1px",
        color: COLORS.textDisabled,
      },
      FIGMA_STATE_VARIANTS.directionUp.disabled,
    );
    await expectDisabledPatterns(up, FIGMA_STATE_VARIANTS.directionUp.disabled);

    await seedStageSelect(page);
    await blurActiveElement(page);
    const stageSelectHeadingRoot = page.locator(
      'h1[data-heading="stage-select"]',
    );
    const stageSelectHeading = stageSelectHeadingRoot.locator("img");
    const stageSelectPanel = page
      .locator('[data-screen="stage-select"] > div')
      .first();
    await expectDevicePixelCrispness(
      stageSelectHeading,
      contract.pixelScale,
      contract.dpr,
      "stage-select PixelHeading",
    );
    await expectFloorCenteredPixelImage(
      stageSelectHeading,
      stageSelectPanel,
      "stage-select PixelHeading",
    );
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(stageSelectHeadingRoot).toHaveAttribute("data-scale", "1");
    await waitForPixelAssets(page);
    await blurActiveElement(page);
    await expectDevicePixelCrispness(
      stageSelectHeading,
      1,
      contract.dpr,
      "844x390 stage-select PixelHeading",
    );
    await expectFloorCenteredPixelImage(
      stageSelectHeading,
      stageSelectPanel,
      "844x390 stage-select PixelHeading",
    );
    for (const viewport of [
      { width: 375, height: 844 },
      { width: 393, height: 844 },
    ]) {
      await expectScaleOneHeadingAtViewport(
        page,
        stageSelectHeadingRoot,
        stageSelectPanel,
        viewport,
        contract.dpr,
        `${viewport.width}x${viewport.height} stage-select PixelHeading`,
      );
      await expectControlStyle(
        page.getByRole("button", {
          name: "ステージ3、いまのステージ",
        }),
        {
          backgroundColor: COLORS.surface,
          borderColor: COLORS.borderControl,
          borderWidth: "1px",
        },
        FIGMA_STATE_VARIANTS.stageCurrent.default,
      );
      await expectEvenIntegerBoundingBox(
        stageSelectPanel,
        `${viewport.width}x${viewport.height} stage-select Panel`,
      );
    }
    await page.setViewportSize(contract.viewport);
    await expect(stageSelectHeadingRoot).toHaveAttribute(
      "data-scale",
      String(contract.pixelScale),
    );
    const continueButton = page.getByRole("button", { name: "続きから" });
    const fillVariants =
      contract.viewport.width === 390
        ? FIGMA_STATE_VARIANTS.primaryCompactFill
        : FIGMA_STATE_VARIANTS.primaryStandardFill;
    await expect(continueButton).toHaveAttribute("data-width", "fill");
    await expect(continueButton).toHaveAttribute(
      "data-size",
      contract.viewport.width === 390 ? "compact" : "standard",
    );
    await expectControlStyle(
      continueButton,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
        color: COLORS.textOnAction,
      },
      fillVariants.default,
    );
    await continueButton.hover();
    await expectControlStyle(
      continueButton,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
        color: COLORS.textOnAction,
      },
      fillVariants.hover,
    );
    await expectHighlight(
      continueButton,
      COLORS.actionHighlight,
      fillVariants.hover,
    );
    await holdPressedWithoutClick(
      page,
      continueButton,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.borderControl,
        borderWidth: "4px",
        color: COLORS.textOnAction,
      },
      fillVariants.pressed,
    );
    await blurActiveElement(page);
    await page.keyboard.press("Tab");
    await continueButton.focus();
    await expectControlStyle(
      continueButton,
      {
        backgroundColor: COLORS.actionPrimary,
        borderColor: COLORS.actionHighlight,
        borderWidth: "2px",
        color: COLORS.textOnAction,
      },
      fillVariants.focus,
    );
    await expectPrimaryFocusOutline(continueButton, fillVariants.focus);
    await continueButton.evaluate((element) =>
      element.setAttribute("disabled", ""),
    );
    await expect(continueButton).toBeDisabled();
    await expectControlStyle(
      continueButton,
      {
        backgroundColor: COLORS.actionDisabled,
        borderColor: COLORS.borderSubtle,
        borderWidth: "1px",
        color: COLORS.textDisabled,
      },
      fillVariants.disabled,
    );
    await expectDisabledPatterns(continueButton, fillVariants.disabled);
    await continueButton.evaluate((element) =>
      element.removeAttribute("disabled"),
    );
    await blurActiveElement(page);
    const current = page.getByRole("button", {
      name: "ステージ3、いまのステージ",
    });
    const locked = page.getByRole("button", {
      name: "ステージ4、ロック中",
    });
    await expect(current).toHaveAttribute("data-figma-node-id", "87:7568");
    await expectControlStyle(
      current,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.stageCurrent.default,
    );
    await expectStageContentOffset(
      current,
      "3px",
      "11px",
      4,
      12,
      FIGMA_STATE_VARIANTS.stageCurrent.default,
    );
    await current.hover();
    await expectControlStyle(
      current,
      {
        backgroundColor: COLORS.canvas,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.stageCurrent.hover,
    );
    await expectHighlight(
      current,
      COLORS.actionHighlight,
      FIGMA_STATE_VARIANTS.stageCurrent.hover,
    );
    await holdPressedWithoutClick(
      page,
      current,
      {
        backgroundColor: COLORS.board,
        borderColor: COLORS.borderControl,
        borderWidth: "4px",
      },
      FIGMA_STATE_VARIANTS.stageCurrent.pressed,
      () =>
        expectStageContentOffset(
          current,
          "1px",
          "9px",
          5,
          13,
          FIGMA_STATE_VARIANTS.stageCurrent.pressed,
        ),
    );
    await blurActiveElement(page);
    await page.keyboard.press("Tab");
    await current.focus();
    await expectControlStyle(
      current,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.focus,
        borderWidth: "2px",
      },
      FIGMA_STATE_VARIANTS.stageCurrent.focus,
    );
    await expectStageContentOffset(
      current,
      "2px",
      "10px",
      4,
      12,
      FIGMA_STATE_VARIANTS.stageCurrent.focus,
    );

    await expect(locked).toBeDisabled();
    await expect(locked).toHaveAttribute("data-progress", "locked");
    await expectControlStyle(
      locked,
      {
        backgroundColor: COLORS.surface,
        borderColor: COLORS.borderControl,
        borderWidth: "1px",
      },
      FIGMA_STATE_VARIANTS.stageLocked,
    );
    await expectStageContentOffset(
      locked,
      "3px",
      "11px",
      4,
      12,
      FIGMA_STATE_VARIANTS.stageLocked,
    );
    await expectDisabledPatterns(locked, FIGMA_STATE_VARIANTS.stageLocked);

    await current.click();
    await expect(page.getByTestId("game-play")).toHaveAttribute(
      "data-presentation-phase",
      "idle",
    );
    const obstacle = page
      .locator('[data-testid="board-tile"][data-kind="obstacle"]')
      .first();
    await expect(obstacle).toBeVisible();
    await expectDevicePixelCrispness(
      obstacle,
      contract.pixelScale,
      contract.dpr,
      "obstacle Tile",
    );

    await page.setViewportSize({ width: 375, height: 844 });
    const gamePlay = page.getByTestId("game-play");
    await expect(gamePlay).toHaveAttribute("data-pixel-scale", "1");
    await expect(board(page)).toHaveAttribute("data-cell-size", "32");
    await expectIntegerBoundingBox(gamePlay, "375x844 GamePlay");
    await expectIntegerBoardGeometry(page);
    await expectDevicePixelCrispness(
      board(page),
      1,
      contract.dpr,
      "375x844 Stage 3 Board",
    );
    await expectVisiblePixelIcons(
      page,
      ["undo", "restart", "help", "close", "up", "right", "down", "left"],
      contract.dpr,
      "375x844 play controls",
    );

    await page.setViewportSize(contract.viewport);
    await expect(gamePlay).toHaveAttribute(
      "data-pixel-scale",
      String(contract.pixelScale),
    );

    if (contract.viewport.width === 1440) {
      await page.evaluate(
        ({ key, value }) => window.localStorage.setItem(key, value),
        {
          key: PROGRESS_STORAGE_KEY,
          value: encodeProgress(STAGE_EIGHT_PROGRESS),
        },
      );
      await page.setViewportSize({ width: 1441, height: 900 });
      await page.goto("/");
      await expect(page.locator('[data-screen="stage-select"]')).toBeVisible();
      await page
        .getByRole("button", { name: "ステージ8、いまのステージ" })
        .click();
      const oddDesktopPlay = page.getByTestId("game-play");
      await expect(oddDesktopPlay).toHaveAttribute("data-layout-mode", "desktop");
      await expect(oddDesktopPlay).toHaveAttribute("data-pixel-scale", "2");
      await expect(oddDesktopPlay).toHaveAttribute(
        "data-board-geometry",
        "9x9",
      );
      await expect(board(page)).toHaveAttribute("data-cell-size", "64");
      await waitForPixelAssets(page);
      await page
        .locator('[data-transition-direction="forward"]')
        .evaluate(async (element) => {
          await Promise.all(
            element.getAnimations().map((animation) => animation.finished),
          );
        });
      await expectEvenIntegerBoundingBox(
        oddDesktopPlay,
        "1441x900 Stage 8 GamePlay",
      );
      const oddDesktopPlayBox = await oddDesktopPlay.boundingBox();
      expect(oddDesktopPlayBox?.x, "1441x900 must floor the inline remainder").toBe(
        236,
      );
      await expectIntegerBoardGeometry(page);
      await expectDevicePixelCrispness(
        board(page),
        2,
        contract.dpr,
        "1441x900 Stage 8 Board",
      );
      await expectVisiblePixelIcons(
        page,
        ["undo", "restart", "help", "close", "up", "right", "down", "left"],
        contract.dpr,
        "1441x900 play controls",
      );
      await page.setViewportSize(contract.viewport);
    }

    await page.evaluate(
      ({ key, value }) => window.localStorage.setItem(key, value),
      {
        key: PROGRESS_STORAGE_KEY,
        value: encodeProgress(GAME_CLEAR_PROGRESS),
      },
    );
    await page.goto("/");
    await expect(page.locator('[data-screen="game-clear"]')).toBeVisible();
    await waitForPixelAssets(page);
    await page.keyboard.press("Tab");
    const restartGameButton = page.getByRole("button", {
      name: "ステージ1から遊ぶ",
    });
    await restartGameButton.focus();
    const gameClearFocusVariant =
      contract.viewport.width === 390
        ? FIGMA_STATE_VARIANTS.primaryCompactFill.focus
        : FIGMA_STATE_VARIANTS.primaryStandardFill.focus;
    await expect(restartGameButton).toBeFocused();
    await expectPrimaryFocusOutline(
      restartGameButton,
      gameClearFocusVariant,
    );
    await expectFocusOutlineUnclipped(restartGameButton, gameClearFocusVariant);
    await expectDevicePixelCrispness(
      page.locator('h1[data-heading="game-clear"] img'),
      contract.pixelScale,
      contract.dpr,
      "game-clear PixelHeading",
    );
  });
});
