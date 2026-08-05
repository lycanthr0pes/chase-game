import { readFile } from "node:fs/promises";
import path from "node:path";

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  REDUCED_MOTION_QUERY,
  usePrefersReducedMotion,
} from "@/components/game/play";

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: originalMatchMedia,
  });
  vi.restoreAllMocks();
});

describe("usePrefersReducedMotion", () => {
  it("reads the initial media value and follows change events", () => {
    let matches = true;
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    const mediaQuery = {
      get matches() {
        return matches;
      },
      media: REDUCED_MOTION_QUERY,
      onchange: null,
      addEventListener: vi.fn(
        (_type: "change", listener: (event: MediaQueryListEvent) => void) => {
          listeners.add(listener);
        },
      ),
      removeEventListener: vi.fn(
        (_type: "change", listener: (event: MediaQueryListEvent) => void) => {
          listeners.delete(listener);
        },
      ),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList;
    const matchMedia = vi.fn(() => mediaQuery);
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: matchMedia,
    });

    const view = renderHook(() => usePrefersReducedMotion());

    expect(view.result.current).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith(REDUCED_MOTION_QUERY);
    expect(mediaQuery.addEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function),
    );

    act(() => {
      matches = false;
      const event = { matches, media: REDUCED_MOTION_QUERY } as MediaQueryListEvent;
      for (const listener of listeners) {
        listener(event);
      }
    });

    expect(view.result.current).toBe(false);
    view.unmount();
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function),
    );
    expect(listeners).toHaveLength(0);
  });

  it("honors an explicit override without changing the stored preference", () => {
    const mediaQuery = {
      matches: true,
      media: REDUCED_MOTION_QUERY,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => mediaQuery),
    });

    const { result } = renderHook(() => usePrefersReducedMotion(false));
    expect(result.current).toBe(false);
  });

  it("removes horizontal screen motion when reduced motion is requested", async () => {
    const css = await readFile(
      path.join(process.cwd(), "app", "game-app.module.css"),
      "utf8",
    );

    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css.match(/240ms steps\(12, end\)/g)?.length).toBeGreaterThanOrEqual(
      4,
    );
    expect(
      css.match(/translate3d\(100vw, 0, 0\)/g)?.length,
    ).toBeGreaterThanOrEqual(2);
    expect(
      css.match(/translate3d\(-100vw, 0, 0\)/g)?.length,
    ).toBeGreaterThanOrEqual(2);
    expect(css).toContain(
      '.screenTransition[data-transition-direction="forward"]',
    );
    expect(css).toContain(
      '.screenTransition[data-transition-direction="backward"]',
    );
    expect(css).toContain(
      '.screenTransitionOutgoing[data-transition-exit-direction="forward"]',
    );
    expect(css).toContain(
      '.screenTransitionOutgoing[data-transition-exit-direction="backward"]',
    );

    const reducedMotionRules = css.slice(
      css.indexOf("@media (prefers-reduced-motion: reduce)"),
    );
    expect(reducedMotionRules).toContain(
      ".screenTransition[data-transition-direction]",
    );
    expect(reducedMotionRules).toContain(
      ".screenTransitionOutgoing[data-transition-exit-direction]",
    );
    expect(reducedMotionRules).toMatch(/animation:\s*none;/);
    expect(reducedMotionRules).toMatch(/transform:\s*none;/);
  });
});
