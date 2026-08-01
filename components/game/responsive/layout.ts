import { getBoardGeometry } from "@/components/game/board";
import type { PixelScale } from "@/lib/visual";

export const MOBILE_BREAKPOINT = 768;
export const DESKTOP_BREAKPOINT = 1024;
export const LOW_HEIGHT_LANDSCAPE_MAX_HEIGHT = 600;
export const SIDE_RAIL_WIDTH = 280;

const MOBILE_NARROW_MAX_WIDTH = 320;
const FIXED_SINGLE_SCALE_MOBILE_WIDTHS = new Set([320, 390]);
const MOBILE_SHORT_MAX_HEIGHT = 568;
const MOBILE_NARROW_INSET = 12;
const DEFAULT_OUTER_INSET = 16;
const COMPACT_OUTER_INSET = 32;
const DESKTOP_OUTER_INSET = 32;
const LOW_HEIGHT_OUTER_INSET = 12;
const MOBILE_HUD_HEIGHT = 64;
const STATUS_HEIGHT = 48;
const CONTROLS_HEIGHT = 144;
const MOBILE_SHORT_GAPS = 16;
const STACKED_GAPS = 36;
const COMPACT_GAPS = 48;
const SIDE_RAIL_GAP = 32;
const LOW_HEIGHT_SIDE_RAIL_GAP = 16;

export interface CssSize {
  width: number;
  height: number;
}

export type ResponsiveLayoutMode =
  | "mobile"
  | "compact"
  | "desktop"
  | "low-height-landscape";

export type ResponsiveArrangement = "stacked" | "side-rail";
export type ResponsiveHudLayout = "horizontal" | "stacked";
export type ResponsiveUtilityLayout = "vertical" | "horizontal";

export interface ResponsiveModeContract {
  arrangement: ResponsiveArrangement;
  hudLayout: ResponsiveHudLayout;
  utilityLayout: ResponsiveUtilityLayout;
  responsiveFigmaNodeId: string;
  canonicalFigmaNodeId: "108:7" | "108:8";
}

export const RESPONSIVE_LAYOUT_CONTRACT = {
  mobile: {
    arrangement: "stacked",
    hudLayout: "horizontal",
    utilityLayout: "vertical",
    responsiveFigmaNodeId: "125:10861",
    canonicalFigmaNodeId: "108:8",
  },
  compact: {
    arrangement: "stacked",
    hudLayout: "horizontal",
    utilityLayout: "vertical",
    responsiveFigmaNodeId: "125:10862",
    canonicalFigmaNodeId: "108:8",
  },
  desktop: {
    arrangement: "side-rail",
    hudLayout: "stacked",
    utilityLayout: "horizontal",
    responsiveFigmaNodeId: "125:10864",
    canonicalFigmaNodeId: "108:7",
  },
  "low-height-landscape": {
    arrangement: "side-rail",
    hudLayout: "horizontal",
    utilityLayout: "horizontal",
    responsiveFigmaNodeId: "125:10863",
    canonicalFigmaNodeId: "108:7",
  },
} as const satisfies Record<ResponsiveLayoutMode, ResponsiveModeContract>;

export interface ChoosePixelScaleOptions {
  rows: number;
  columns: number;
  availableWidth: number;
  availableHeight: number;
}

export interface ResponsiveGameLayoutOptions {
  viewportWidth: number;
  viewportHeight: number;
  rows?: number;
  columns?: number;
  availableBoardArea?: CssSize;
  allowScaleOneOverflow?: boolean;
}

export interface ResponsiveGameLayout {
  mode: ResponsiveLayoutMode;
  arrangement: ResponsiveArrangement;
  hudLayout: ResponsiveHudLayout;
  utilityLayout: ResponsiveUtilityLayout;
  pixelScale: PixelScale;
  viewport: CssSize;
  availableBoardArea: CssSize;
  boardSize: CssSize;
  sideRailWidth: 0 | typeof SIDE_RAIL_WIDTH;
  responsiveFigmaNodeId: string;
  canonicalFigmaNodeId: "108:7" | "108:8";
}

function normalizePositiveCssPixels(value: number, name: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite CSS pixel value.`);
  }

  return Math.floor(value);
}

function normalizeSize(size: CssSize, name: string): CssSize {
  return {
    width: normalizePositiveCssPixels(size.width, `${name} width`),
    height: normalizePositiveCssPixels(size.height, `${name} height`),
  };
}

export function choosePixelScale({
  rows,
  columns,
  availableWidth,
  availableHeight,
}: ChoosePixelScaleOptions): PixelScale {
  const available = normalizeSize(
    { width: availableWidth, height: availableHeight },
    "Available board area",
  );

  for (const scale of [2, 1] as const) {
    const board = getBoardGeometry(rows, columns, scale);

    if (board.width <= available.width && board.height <= available.height) {
      return scale;
    }
  }

  const minimum = getBoardGeometry(rows, columns, 1);
  throw new RangeError(
    `${rows}x${columns} board requires at least ${minimum.width}x${minimum.height} CSS pixels at scale 1.`,
  );
}

export function getResponsiveLayoutMode(
  viewportWidth: number,
  viewportHeight: number,
): ResponsiveLayoutMode {
  const viewport = normalizeSize(
    { width: viewportWidth, height: viewportHeight },
    "Viewport",
  );

  if (
    viewport.width > viewport.height &&
    viewport.height <= LOW_HEIGHT_LANDSCAPE_MAX_HEIGHT
  ) {
    return "low-height-landscape";
  }

  if (viewport.width < MOBILE_BREAKPOINT) {
    return "mobile";
  }

  if (viewport.width < DESKTOP_BREAKPOINT) {
    return "compact";
  }

  return "desktop";
}

function getDerivedBoardArea(
  viewport: CssSize,
  mode: ResponsiveLayoutMode,
  rows: number,
  columns: number,
): CssSize {
  const maximumBoard = getBoardGeometry(rows, columns, 2);
  let width: number;
  let height: number;

  switch (mode) {
    case "mobile": {
      const inlineInset =
        viewport.width <= MOBILE_NARROW_MAX_WIDTH
          ? MOBILE_NARROW_INSET
          : DEFAULT_OUTER_INSET;
      const isShort = viewport.height <= MOBILE_SHORT_MAX_HEIGHT;
      const blockInset = isShort ? 24 : DEFAULT_OUTER_INSET;
      const statusHeight = isShort ? 0 : STATUS_HEIGHT;
      const gaps = isShort ? MOBILE_SHORT_GAPS : STACKED_GAPS;

      width = viewport.width - inlineInset * 2;
      height =
        viewport.height -
        blockInset * 2 -
        MOBILE_HUD_HEIGHT -
        statusHeight -
        CONTROLS_HEIGHT -
        gaps;
      break;
    }
    case "compact":
      width = viewport.width - COMPACT_OUTER_INSET * 2;
      height =
        viewport.height -
        COMPACT_OUTER_INSET * 2 -
        MOBILE_HUD_HEIGHT -
        STATUS_HEIGHT -
        CONTROLS_HEIGHT -
        COMPACT_GAPS;
      break;
    case "low-height-landscape":
      width =
        viewport.width -
        LOW_HEIGHT_OUTER_INSET * 2 -
        SIDE_RAIL_WIDTH -
        LOW_HEIGHT_SIDE_RAIL_GAP;
      height = viewport.height - LOW_HEIGHT_OUTER_INSET * 2;
      break;
    case "desktop":
      width =
        viewport.width -
        DESKTOP_OUTER_INSET * 2 -
        SIDE_RAIL_WIDTH -
        SIDE_RAIL_GAP;
      height = viewport.height - DESKTOP_OUTER_INSET * 2;
      break;
  }

  return normalizeSize(
    {
      width: Math.min(width, maximumBoard.width),
      height: Math.min(height, maximumBoard.height),
    },
    "Derived board area",
  );
}

export function resolveResponsiveGameLayout({
  viewportWidth,
  viewportHeight,
  rows = 9,
  columns = 9,
  availableBoardArea,
  allowScaleOneOverflow = false,
}: ResponsiveGameLayoutOptions): ResponsiveGameLayout {
  const viewport = normalizeSize(
    { width: viewportWidth, height: viewportHeight },
    "Viewport",
  );
  const mode = getResponsiveLayoutMode(viewport.width, viewport.height);
  const contract = RESPONSIVE_LAYOUT_CONTRACT[mode];
  const available = availableBoardArea
    ? normalizeSize(availableBoardArea, "Available board area")
    : getDerivedBoardArea(viewport, mode, rows, columns);
  const minimumBoard = getBoardGeometry(rows, columns, 1);
  const scaleOneFits =
    minimumBoard.width <= available.width &&
    minimumBoard.height <= available.height;
  const fittingPixelScale: PixelScale =
    allowScaleOneOverflow && !scaleOneFits
      ? 1
      : choosePixelScale({
          rows,
          columns,
          availableWidth: available.width,
          availableHeight: available.height,
        });
  const pixelScale: PixelScale =
    mode === "mobile" && FIXED_SINGLE_SCALE_MOBILE_WIDTHS.has(viewport.width)
      ? 1
      : fittingPixelScale;
  const board = getBoardGeometry(rows, columns, pixelScale);

  return {
    mode,
    arrangement: contract.arrangement,
    hudLayout: contract.hudLayout,
    utilityLayout: contract.utilityLayout,
    pixelScale,
    viewport,
    availableBoardArea: available,
    boardSize: { width: board.width, height: board.height },
    sideRailWidth:
      contract.arrangement === "side-rail" ? SIDE_RAIL_WIDTH : 0,
    responsiveFigmaNodeId: contract.responsiveFigmaNodeId,
    canonicalFigmaNodeId: contract.canonicalFigmaNodeId,
  };
}
