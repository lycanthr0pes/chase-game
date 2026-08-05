import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const GLOBALS_PATH = path.join(process.cwd(), "app", "globals.css");
const LAYOUT_PATH = path.join(process.cwd(), "app", "layout.tsx");
const GAME_APP_STYLES_PATH = path.join(
  process.cwd(),
  "app",
  "game-app.module.css",
);
const DIALOG_STYLES_PATH = path.join(
  process.cwd(),
  "components",
  "game",
  "dialog",
  "Dialog.module.css",
);

const FIGMA_PRIMITIVES = {
  "--primitive-parchment-50": "#f8eed8",
  "--primitive-parchment-0": "#fffaf0",
  "--primitive-sand-300": "#eacf9a",
  "--primitive-sand-400": "#ddbe83",
  "--primitive-sand-600": "#b49a6c",
  "--primitive-charcoal-800": "#38313a",
  "--primitive-charcoal-900": "#29262e",
  "--primitive-charcoal-950": "#25232a",
  "--primitive-umber-500": "#79644d",
  "--primitive-umber-700": "#6b513d",
  "--primitive-orange-700": "#c0501c",
  "--primitive-slate-600": "#5b708d",
  "--primitive-taupe-700": "#5f5961",
  "--primitive-green-700": "#39734f",
  "--primitive-red-700": "#b83e48",
  "--primitive-cobalt-700": "#1b55c9",
  "--primitive-sky-100": "#c7eaf4",
  "--primitive-coral-300": "#e99a8e",
} as const;

const FIGMA_SEMANTIC_ALIASES = {
  "--color-canvas": "--primitive-parchment-50",
  "--color-page-background": "--primitive-sky-100",
  "--color-surface": "--primitive-parchment-0",
  "--color-board": "--primitive-sand-400",
  "--color-floor": "--primitive-sand-300",
  "--color-wall": "--primitive-charcoal-900",
  "--color-obstacle": "--primitive-umber-700",
  "--color-cat": "--primitive-orange-700",
  "--color-mouse": "--primitive-slate-600",
  "--color-success": "--primitive-green-700",
  "--color-invalid": "--primitive-red-700",
  "--color-text-primary": "--primitive-charcoal-950",
  "--color-text-muted": "--primitive-taupe-700",
  "--color-border-subtle": "--primitive-sand-600",
  "--color-border-control": "--primitive-charcoal-800",
  "--color-grid": "--primitive-umber-500",
  "--color-focus": "--primitive-cobalt-700",
  "--color-scrim": "--primitive-charcoal-950",
  "--color-action-primary": "--primitive-cobalt-700",
  "--color-action-disabled": "--primitive-sand-300",
  "--color-action-highlight": "--primitive-parchment-0",
  "--color-text-on-action": "--primitive-parchment-0",
  "--color-text-disabled": "--primitive-charcoal-800",
  "--color-shadow-soft": "--primitive-umber-500",
  "--color-cat-accent": "--primitive-coral-300",
} as const;

const FIGMA_METRICS = {
  "--space-xs": "4px",
  "--space-sm": "8px",
  "--space-md": "12px",
  "--space-lg": "16px",
  "--space-xl": "24px",
  "--space-2xl": "32px",
  "--size-pixel-base": "1px",
  "--size-tile": "32px",
  "--size-actor": "24px",
  "--size-icon": "16px",
  "--size-control-min": "44px",
  "--radius-none": "0px",
  "--radius-soft": "8px",
  "--radius-frame": "16px",
  "--stroke-thin": "1px",
  "--stroke-focus": "2px",
  "--stroke-heavy": "4px",
  "--motion-button": "0ms",
  "--motion-actor": "160ms",
  "--motion-dialog": "0ms",
  "--motion-capture": "240ms",
} as const;

const WCAG_CONTRAST_REQUIREMENTS = [
  {
    foreground: "--color-text-primary",
    background: "--color-surface",
    minimum: 4.5,
    usage: "primary text on surface",
  },
  {
    foreground: "--color-text-muted",
    background: "--color-canvas",
    minimum: 4.5,
    usage: "muted text on canvas",
  },
  {
    foreground: "--color-text-on-action",
    background: "--color-action-primary",
    minimum: 4.5,
    usage: "action text on primary action",
  },
  {
    foreground: "--color-text-on-action",
    background: "--color-success",
    minimum: 4.5,
    usage: "badge text on success",
  },
  {
    foreground: "--color-text-disabled",
    background: "--color-action-disabled",
    minimum: 4.5,
    usage: "disabled text on disabled action",
  },
  {
    foreground: "--color-border-control",
    background: "--color-surface",
    minimum: 3,
    usage: "control border on surface",
  },
  {
    foreground: "--color-grid",
    background: "--color-floor",
    minimum: 3,
    usage: "board grid on floor",
  },
  {
    foreground: "--color-focus",
    background: "--color-surface",
    minimum: 3,
    usage: "focus indicator on surface",
  },
  {
    foreground: "--color-focus",
    background: "--color-canvas",
    minimum: 3,
    usage: "focus indicator on canvas",
  },
  {
    foreground: "--color-invalid",
    background: "--color-surface",
    minimum: 3,
    usage: "invalid status on surface",
  },
  {
    foreground: "--color-success",
    background: "--color-surface",
    minimum: 3,
    usage: "success status on surface",
  },
  {
    foreground: "--color-cat",
    background: "--color-floor",
    minimum: 3,
    usage: "cat semantic color on floor",
  },
  {
    foreground: "--color-mouse",
    background: "--color-floor",
    minimum: 3,
    usage: "mouse semantic color on floor",
  },
  {
    foreground: "--color-wall",
    background: "--color-floor",
    minimum: 3,
    usage: "wall on floor",
  },
  {
    foreground: "--color-obstacle",
    background: "--color-floor",
    minimum: 3,
    usage: "obstacle on floor",
  },
] as const satisfies readonly {
  foreground: keyof typeof FIGMA_SEMANTIC_ALIASES;
  background: keyof typeof FIGMA_SEMANTIC_ALIASES;
  minimum: 3 | 4.5;
  usage: string;
}[];

function readCustomProperties(css: string): Record<string, string> {
  const root = css.match(/:root\s*{([\s\S]*?)}/)?.[1];

  if (!root) {
    throw new Error("app/globals.css must contain a :root token block");
  }

  return Object.fromEntries(
    [...root.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(
      ([, name, value]) => [name, value.trim()],
    ),
  );
}

function resolveSemanticHex(
  tokens: Record<string, string>,
  semanticName: keyof typeof FIGMA_SEMANTIC_ALIASES,
): string {
  const alias = tokens[semanticName]?.match(/^var\((--[a-z0-9-]+)\)$/)?.[1];

  if (!alias) {
    throw new Error(`${semanticName} must resolve through a primitive variable`);
  }

  const value = tokens[alias];

  if (!value || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error(`${semanticName} must resolve to a six-digit hex color`);
  }

  return value;
}

function relativeLuminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((channel) => Number.parseInt(channel, 16) / 255);

  if (!channels || channels.length !== 3) {
    throw new Error(`Invalid RGB color: ${hex}`);
  }

  const [red, green, blue] = channels.map((channel) =>
    channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4,
  );

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

describe("Figma CSS custom properties", () => {
  it("syncs the complete approved Variables set without code-only tokens", async () => {
    const tokens = readCustomProperties(await readFile(GLOBALS_PATH, "utf8"));
    const semanticTokens = Object.fromEntries(
      Object.entries(FIGMA_SEMANTIC_ALIASES).map(([name, target]) => [
        name,
        `var(${target})`,
      ]),
    );

    expect(tokens).toEqual({
      ...FIGMA_PRIMITIVES,
      ...semanticTokens,
      ...FIGMA_METRICS,
    });
    expect(Object.keys(tokens)).toHaveLength(64);
  });

  it("preserves Figma semantic aliases and their resolved light values", async () => {
    const tokens = readCustomProperties(await readFile(GLOBALS_PATH, "utf8"));

    for (const [semanticName, primitiveName] of Object.entries(
      FIGMA_SEMANTIC_ALIASES,
    )) {
      expect(tokens[semanticName]).toBe(`var(${primitiveName})`);
      expect(tokens[primitiveName]).toBe(
        FIGMA_PRIMITIVES[primitiveName as keyof typeof FIGMA_PRIMITIVES],
      );
    }
  });

  it("keeps primary semantic color pairings at WCAG 2.2 AA contrast", async () => {
    const tokens = readCustomProperties(await readFile(GLOBALS_PATH, "utf8"));

    for (const requirement of WCAG_CONTRAST_REQUIREMENTS) {
      const foreground = resolveSemanticHex(tokens, requirement.foreground);
      const background = resolveSemanticHex(tokens, requirement.background);
      const ratio = contrastRatio(foreground, background);
      const diagnostic = [
        requirement.usage,
        `${requirement.foreground} ${foreground}`,
        `${requirement.background} ${background}`,
        `${ratio.toFixed(3)}:1`,
        `requires ${requirement.minimum}:1`,
      ].join("; ");

      expect(ratio, diagnostic).toBeGreaterThanOrEqual(requirement.minimum);
    }
  });

  it("loads the global token sheet from the App Router root layout", async () => {
    const layout = await readFile(LAYOUT_PATH, "utf8");

    expect(layout).toContain('import "./globals.css";');
  });

  it("uses the approved rounded heavy inner-frame tokens on decorated screens and results", async () => {
    const [gameAppStyles, dialogStyles] = await Promise.all([
      readFile(GAME_APP_STYLES_PATH, "utf8"),
      readFile(DIALOG_STYLES_PATH, "utf8"),
    ]);
    const screenInnerFrame = gameAppStyles.match(
      /\.catHoodContent\s*{([\s\S]*?)}/,
    )?.[1];
    const resultInnerFrame = dialogStyles.match(
      /\.catHoodDialogContent\s*{([\s\S]*?)}/,
    )?.[1];

    expect(screenInnerFrame).toContain(
      "border: var(--stroke-heavy) solid var(--color-border-control);",
    );
    expect(screenInnerFrame).toContain("border-radius: var(--radius-frame);");
    expect(gameAppStyles).toContain(".titlePanel .catHoodContent {");
    expect(gameAppStyles).toContain(".stageSelectPanel .catHoodContent {");
    expect(gameAppStyles).toContain(".gameClearPanel .catHoodContent {");

    expect(resultInnerFrame).toContain(
      "border: var(--stroke-heavy) solid var(--color-border-control);",
    );
    expect(resultInnerFrame).toContain("border-radius: var(--radius-frame);");
  });
});
