import { readFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

const GLOBALS_PATH = path.join(process.cwd(), "app", "globals.css");
const LAYOUT_PATH = path.join(process.cwd(), "app", "layout.tsx");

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
} as const;

const FIGMA_SEMANTIC_ALIASES = {
  "--color-canvas": "--primitive-parchment-50",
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
  "--stroke-thin": "1px",
  "--stroke-focus": "2px",
  "--stroke-heavy": "4px",
  "--motion-button": "0ms",
  "--motion-actor": "160ms",
  "--motion-dialog": "0ms",
  "--motion-capture": "240ms",
} as const;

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
    expect(Object.keys(tokens)).toHaveLength(57);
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

  it("loads the global token sheet from the App Router root layout", async () => {
    const layout = await readFile(LAYOUT_PATH, "utf8");

    expect(layout).toContain('import "./globals.css";');
  });
});
