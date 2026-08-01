import { readFile } from "node:fs/promises";
import path from "node:path";

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  Board,
  getActorSpriteGeometry,
  getBoardGeometry,
  getCaptureSpriteGeometry,
  type TerrainKind,
} from "@/components/game/board";
import { PIXEL_ASSET_MANIFEST, type PixelScale } from "@/lib/visual";

const FLOOR_3X3 = [
  ["floor", "floor", "floor"],
  ["floor", "floor", "floor"],
  ["floor", "floor", "floor"],
] as const satisfies readonly (readonly TerrainKind[])[];

afterEach(cleanup);

describe("Board", () => {
  it("renders scale 1 terrain as a separate 32px CSS Grid layer", () => {
    render(
      <Board
        scale={1}
        summary="2行3列。猫は1行1列、ネズミは2行3列。"
        terrain={[
          ["floor", "wall", "obstacle"],
          ["wall", "floor", "floor"],
        ]}
      />,
    );

    const board = screen.getByRole("img", {
      name: "2行3列。猫は1行1列、ネズミは2行3列。",
    });
    const terrainLayer = screen.getByTestId("board-terrain-layer");
    const tiles = within(terrainLayer).getAllByTestId("board-tile");

    expect(board).toHaveAttribute("data-figma-node-id", "79:8318");
    expect(board).toHaveAttribute("data-scale", "1");
    expect(board).toHaveAttribute("data-cell-size", "32");
    expect(board).toHaveStyle({ padding: "4px" });
    expect(terrainLayer).toHaveStyle({
      width: "96px",
      height: "64px",
      gridTemplateColumns: "repeat(3, 32px)",
      gridTemplateRows: "repeat(2, 32px)",
    });
    expect(tiles).toHaveLength(6);
    expect(tiles[0]).toHaveStyle({
      width: "32px",
      height: "32px",
      backgroundImage: 'url("/assets/pixel/tiles/floor.png")',
      backgroundSize: "32px 32px",
    });
    expect(tiles[1]).toHaveStyle({
      backgroundImage: 'url("/assets/pixel/tiles/wall.png")',
    });
    expect(tiles[2]).toHaveStyle({
      backgroundImage: 'url("/assets/pixel/tiles/obstacle.png")',
    });
    expect(board.querySelector("canvas")).not.toBeInTheDocument();
  });

  it("renders scale 2 actors on a separate 64px layer using sprite crops", () => {
    render(
      <Board
        actors={[
          {
            character: "cat",
            position: { row: 1, col: 0 },
            facing: "right",
            frame: "stepB",
            movement: { direction: "right", jump: 3 },
          },
          {
            character: "mouse",
            position: { row: 0, col: 2 },
            facing: "left",
            frame: "idle",
          },
        ]}
        scale={2}
        state="locked"
        summary="3行3列。猫は2行1列から右へ移動中。ネズミは1行3列。"
        terrain={FLOOR_3X3}
      />,
    );

    const board = screen.getByRole("img");
    const actorLayer = screen.getByTestId("board-actor-layer");
    const [cat, mouse] = within(actorLayer).getAllByTestId("board-actor");

    expect(board).toHaveAttribute("data-scale", "2");
    expect(board).toHaveAttribute("data-cell-size", "64");
    expect(board).toHaveAttribute("data-state", "locked");
    expect(board).toHaveAttribute("aria-busy", "true");
    expect(board).toHaveStyle({ padding: "8px" });
    expect(actorLayer).toHaveStyle({
      width: "192px",
      height: "192px",
      gridTemplateColumns: "repeat(3, 64px)",
      gridTemplateRows: "repeat(3, 64px)",
    });

    expect(cat).not.toHaveAttribute("aria-hidden");
    expect(actorLayer).toHaveAttribute("aria-hidden", "true");
    expect(cat).toHaveStyle({
      gridColumnStart: "1",
      gridRowStart: "2",
      width: "64px",
      height: "64px",
      left: "48px",
      top: "0px",
      backgroundImage: 'url("/assets/pixel/actors/cat.png")',
      backgroundSize: "192px 256px",
      backgroundPosition: "-128px -64px",
    });
    expect(mouse).toHaveStyle({
      gridColumnStart: "3",
      gridRowStart: "1",
      backgroundImage: 'url("/assets/pixel/actors/mouse.png")',
      backgroundSize: "192px 256px",
      backgroundPosition: "0px -192px",
    });
  });

  it("uses the horizontal capture strip and hides normal actors", () => {
    render(
      <Board
        actors={[
          {
            character: "cat",
            position: { row: 1, col: 1 },
            facing: "down",
            frame: "idle",
          },
        ]}
        capture={{ position: { row: 1, col: 1 }, frame: 3 }}
        scale={2}
        state="captured"
        summary="3行3列。2行2列で捕獲。"
        terrain={FLOOR_3X3}
      />,
    );

    expect(screen.queryByTestId("board-actor")).not.toBeInTheDocument();
    expect(screen.getByTestId("board-capture")).toHaveStyle({
      gridColumnStart: "2",
      gridRowStart: "2",
      width: "64px",
      height: "64px",
      backgroundImage: 'url("/assets/pixel/actors/capture.png")',
      backgroundSize: "256px 64px",
      backgroundPosition: "-128px 0px",
    });
  });

  it("renders the Figma blocked-feedback corner brackets at integer scale", () => {
    render(
      <Board
        blockedPosition={{ row: 0, col: 2 }}
        scale={2}
        summary="3行3列。右上のマスには進めません。"
        terrain={FLOOR_3X3}
      />,
    );

    const feedback = screen.getByTestId("board-blocked-feedback");
    const markers = feedback.querySelectorAll("[data-marker]");

    expect(feedback).toHaveAttribute("data-figma-node-id", "74:3311");
    expect(feedback).toHaveStyle({
      gridColumnStart: "3",
      gridRowStart: "1",
      width: "64px",
      height: "64px",
    });
    expect(markers).toHaveLength(8);
    expect(markers[0]).toHaveStyle({
      left: "4px",
      top: "4px",
      width: "16px",
      height: "4px",
    });
    expect(markers[7]).toHaveStyle({
      left: "56px",
      top: "44px",
      width: "4px",
      height: "16px",
    });
    expect(screen.getByTestId("board-feedback-layer")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("rejects fractional coordinates, invalid scales and non-rectangular terrain", () => {
    expect(() =>
      render(
        <Board
          actors={[
            {
              character: "cat",
              position: { row: 0.5, col: 0 },
              facing: "down",
              frame: "idle",
            },
          ]}
          scale={1}
          summary="invalid"
          terrain={FLOOR_3X3}
        />,
      ),
    ).toThrow("integer board coordinate");

    expect(() =>
      render(
        <Board
          scale={3 as PixelScale}
          summary="invalid"
          terrain={FLOOR_3X3}
        />,
      ),
    ).toThrow("Pixel scale must be exactly 1 or 2");

    expect(() =>
      render(
        <Board
          scale={1}
          summary="invalid"
          terrain={[["floor", "floor"], ["floor"]]}
        />,
      ),
    ).toThrow("rectangular");

    expect(() =>
      render(
        <Board
          blockedPosition={{ row: 3, col: 0 }}
          scale={1}
          summary="invalid"
          terrain={FLOOR_3X3}
        />,
      ),
    ).toThrow("Blocked position");
  });
});

describe("integer pixel geometry", () => {
  it("keeps every scale, crop and movement coordinate integral", () => {
    expect(getBoardGeometry(5, 5, 1)).toMatchObject({ width: 168, height: 168 });
    expect(getBoardGeometry(7, 7, 1)).toMatchObject({ width: 232, height: 232 });
    expect(getBoardGeometry(9, 9, 1)).toMatchObject({ width: 296, height: 296 });
    expect(getBoardGeometry(7, 7, 2)).toMatchObject({ width: 464, height: 464 });

    for (const scale of [1, 2] as const) {
      const board = getBoardGeometry(9, 7, scale);
      expect(Object.values(board).every(Number.isInteger)).toBe(true);
      expect(board.cellSize).toBe(32 * scale);
      expect(board.frameSize).toBe(4 * scale);

      for (const direction of PIXEL_ASSET_MANIFEST.directions) {
        for (const frame of PIXEL_ASSET_MANIFEST.frames) {
          for (const jump of [0, 1, 2, 3, 4] as const) {
            const actor = getActorSpriteGeometry(
              "cat",
              direction,
              frame,
              scale,
              { direction, jump },
            );

            expect(Object.values(actor).every(Number.isInteger)).toBe(true);
          }
        }
      }

      for (const frame of [1, 2, 3, 4] as const) {
        const capture = getCaptureSpriteGeometry(frame, scale);
        expect(Object.values(capture).every(Number.isInteger)).toBe(true);
      }
    }
  });

  it("declares both crisp-edges fallback and pixelated rendering", async () => {
    const css = await readFile(
      path.join(
        process.cwd(),
        "components",
        "game",
        "board",
        "Board.module.css",
      ),
      "utf8",
    );

    expect(css).toContain("image-rendering: crisp-edges;");
    expect(css).toContain("image-rendering: pixelated;");
  });
});
