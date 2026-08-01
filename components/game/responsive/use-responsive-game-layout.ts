"use client";

import { useMemo, useSyncExternalStore } from "react";

import {
  resolveResponsiveGameLayout,
  type CssSize,
  type ResponsiveGameLayout,
} from "./layout";

const DEFAULT_SERVER_VIEWPORT: CssSize = { width: 320, height: 568 };

export interface UseResponsiveGameLayoutOptions {
  rows?: number;
  columns?: number;
  availableBoardArea?: CssSize;
  allowScaleOneOverflow?: boolean;
  serverViewport?: CssSize;
}

function viewportKey({ width, height }: CssSize): string {
  return `${Math.floor(width)}x${Math.floor(height)}`;
}

function parseViewportKey(key: string): CssSize {
  const [width, height] = key.split("x").map(Number);

  return { width, height };
}

function subscribeToViewport(onStoreChange: () => void): () => void {
  window.addEventListener("resize", onStoreChange);
  window.addEventListener("orientationchange", onStoreChange);

  return () => {
    window.removeEventListener("resize", onStoreChange);
    window.removeEventListener("orientationchange", onStoreChange);
  };
}

function getBrowserViewportKey(): string {
  return viewportKey({ width: window.innerWidth, height: window.innerHeight });
}

export function useResponsiveGameLayout({
  rows = 9,
  columns = 9,
  availableBoardArea,
  allowScaleOneOverflow = false,
  serverViewport = DEFAULT_SERVER_VIEWPORT,
}: UseResponsiveGameLayoutOptions = {}): ResponsiveGameLayout {
  const serverViewportKey = viewportKey(serverViewport);
  const browserViewportKey = useSyncExternalStore(
    subscribeToViewport,
    getBrowserViewportKey,
    () => serverViewportKey,
  );
  const viewport = parseViewportKey(browserViewportKey);

  return useMemo(
    () =>
      resolveResponsiveGameLayout({
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
        rows,
        columns,
        availableBoardArea,
        allowScaleOneOverflow,
      }),
    [
      allowScaleOneOverflow,
      availableBoardArea,
      columns,
      rows,
      viewport.height,
      viewport.width,
    ],
  );
}
