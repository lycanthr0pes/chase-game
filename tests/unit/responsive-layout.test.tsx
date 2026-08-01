import { readFile } from "node:fs/promises";
import path from "node:path";

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  choosePixelScale,
  resolveResponsiveGameLayout,
  RESPONSIVE_LAYOUT_CONTRACT,
  responsiveLayoutClassNames,
  useResponsiveGameLayout,
  type ResponsiveArrangement,
  type ResponsiveLayoutMode,
} from "@/components/game/responsive";

const VIEWPORT_CASES = [
  [320, 568, "mobile", "stacked", 1],
  [390, 844, "mobile", "stacked", 1],
  [768, 1024, "compact", "stacked", 2],
  [844, 390, "low-height-landscape", "side-rail", 1],
  [1280, 720, "desktop", "side-rail", 2],
  [1440, 900, "desktop", "side-rail", 2],
] as const satisfies readonly (readonly [
  number,
  number,
  ResponsiveLayoutMode,
  ResponsiveArrangement,
  1 | 2,
])[];

const originalViewport = {
  width: window.innerWidth,
  height: window.innerHeight,
};

function setViewport(width: number, height: number): void {
  Object.defineProperties(window, {
    innerWidth: { configurable: true, value: width },
    innerHeight: { configurable: true, value: height },
  });
}

afterEach(() => {
  setViewport(originalViewport.width, originalViewport.height);
});

describe("responsive layout contract", () => {
  it.each(VIEWPORT_CASES)(
    "%ix%i resolves to %s / %s / scale %i for a maximum 9x9 board",
    (viewportWidth, viewportHeight, mode, arrangement, pixelScale) => {
      const layout = resolveResponsiveGameLayout({
        viewportWidth,
        viewportHeight,
        rows: 9,
        columns: 9,
      });

      expect(layout).toMatchObject({
        mode,
        arrangement,
        pixelScale,
        responsiveFigmaNodeId:
          RESPONSIVE_LAYOUT_CONTRACT[mode].responsiveFigmaNodeId,
      });
      expect(layout.sideRailWidth).toBe(arrangement === "side-rail" ? 280 : 0);
      expect([1, 2]).toContain(layout.pixelScale);
      expect(Number.isInteger(layout.pixelScale)).toBe(true);
      expect(Number.isInteger(layout.boardSize.width)).toBe(true);
      expect(Number.isInteger(layout.boardSize.height)).toBe(true);
    },
  );

  it("uses an explicitly measured board area instead of a viewport estimate", () => {
    expect(
      resolveResponsiveGameLayout({
        viewportWidth: 1440,
        viewportHeight: 900,
        availableBoardArea: { width: 400, height: 400 },
      }).pixelScale,
    ).toBe(1);
  });

  it("fits a 9x9 board inside the iPhone 16 landscape safe layout", () => {
    expect(
      resolveResponsiveGameLayout({
        viewportWidth: 734,
        viewportHeight: 343,
        rows: 9,
        columns: 9,
      }),
    ).toMatchObject({
      mode: "low-height-landscape",
      pixelScale: 1,
      availableBoardArea: { width: 414, height: 319 },
      boardSize: { width: 296, height: 296 },
    });
  });

  it("lets boardless screens retain scale 1 below the minimum board height", () => {
    const options = {
      viewportWidth: 734,
      viewportHeight: 300,
      rows: 9,
      columns: 9,
    } as const;

    expect(() => resolveResponsiveGameLayout(options)).toThrow(
      "requires at least 296x296 CSS pixels at scale 1",
    );
    expect(
      resolveResponsiveGameLayout({
        ...options,
        allowScaleOneOverflow: true,
      }),
    ).toMatchObject({
      mode: "low-height-landscape",
      pixelScale: 1,
      boardSize: { width: 296, height: 296 },
    });
  });

  it.each([
    [320, 568],
    [390, 844],
  ] as const)(
    "keeps the canonical %ix%i mobile viewport at 1x for a 5x5 board",
    (viewportWidth, viewportHeight) => {
      expect(
        resolveResponsiveGameLayout({
          viewportWidth,
          viewportHeight,
          rows: 5,
          columns: 5,
        }),
      ).toMatchObject({
        mode: "mobile",
        pixelScale: 1,
        boardSize: { width: 168, height: 168 },
      });
    },
  );

  it.each([391, 700, 767])(
    "selects the maximum fitting scale at a noncanonical %ipx mobile width",
    (viewportWidth) => {
      expect(
        resolveResponsiveGameLayout({
          viewportWidth,
          viewportHeight: 1024,
          rows: 5,
          columns: 5,
        }),
      ).toMatchObject({
        mode: "mobile",
        pixelScale: 2,
        boardSize: { width: 336, height: 336 },
      });
    },
  );
});

describe("choosePixelScale", () => {
  it("chooses the largest exact integer scale that fits", () => {
    expect(
      choosePixelScale({
        rows: 9,
        columns: 9,
        availableWidth: 592,
        availableHeight: 592,
      }),
    ).toBe(2);
    expect(
      choosePixelScale({
        rows: 9,
        columns: 9,
        availableWidth: 591.99,
        availableHeight: 800.75,
      }),
    ).toBe(1);
  });

  it("rejects an area that cannot fit scale 1", () => {
    expect(() =>
      choosePixelScale({
        rows: 9,
        columns: 9,
        availableWidth: 295.99,
        availableHeight: 296,
      }),
    ).toThrow("requires at least 296x296 CSS pixels at scale 1");
  });
});

describe("useResponsiveGameLayout", () => {
  it("updates the pure layout result after a viewport resize", () => {
    setViewport(390, 844);
    const { result } = renderHook(() =>
      useResponsiveGameLayout({ rows: 9, columns: 9 }),
    );

    expect(result.current).toMatchObject({
      mode: "mobile",
      arrangement: "stacked",
      pixelScale: 1,
    });

    act(() => {
      setViewport(1280, 720);
      window.dispatchEvent(new Event("resize"));
    });

    expect(result.current).toMatchObject({
      mode: "desktop",
      arrangement: "side-rail",
      pixelScale: 2,
    });
  });
});

describe("responsive CSS contract", () => {
  it("adds all four safe-area insets without scaling the layout", async () => {
    const css = await readFile(
      path.join(
        process.cwd(),
        "components/game/responsive/ResponsiveGameLayout.module.css",
      ),
      "utf8",
    );

    expect(Object.values(responsiveLayoutClassNames).every(Boolean)).toBe(true);
    expect(css).toContain("env(safe-area-inset-top)");
    expect(css).toContain("env(safe-area-inset-right)");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).toContain("env(safe-area-inset-left)");
    expect(css).toContain('.shell[data-arrangement="stacked"]');
    expect(css).toContain('.shell[data-arrangement="side-rail"]');
    expect(css).not.toMatch(/transform\s*:\s*scale|\bzoom\s*:/);
  });

  it("applies safe-area insets to every app screen and dialog edge", async () => {
    const [screenCss, dialogCss] = await Promise.all([
      readFile(path.join(process.cwd(), "app/game-app.module.css"), "utf8"),
      readFile(
        path.join(
          process.cwd(),
          "components/game/dialog/Dialog.module.css",
        ),
        "utf8",
      ),
    ]);

    for (const css of [screenCss, dialogCss]) {
      expect(css).toContain("env(safe-area-inset-top)");
      expect(css).toContain("env(safe-area-inset-right)");
      expect(css).toContain("env(safe-area-inset-bottom)");
      expect(css).toContain("env(safe-area-inset-left)");
    }
    expect(screenCss).toContain("place-items: safe center");
    expect(dialogCss).toContain("align-items: safe center");
    expect(dialogCss).toContain("justify-content: flex-start");
    expect(dialogCss).toContain("margin-inline-start: round(");
    expect(dialogCss).toContain("max-inline-size: 100%");
  });
});
