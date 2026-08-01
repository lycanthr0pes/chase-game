import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Board, type TerrainKind } from "@/components/game/board";
import type { Direction } from "@/lib/game";
import type {
  CharacterVisual,
  PixelScale,
  SpriteFrame,
} from "@/lib/visual";

const FLOOR_3X3 = [
  ["floor", "floor", "floor"],
  ["floor", "floor", "floor"],
  ["floor", "floor", "floor"],
] as const satisfies readonly (readonly TerrainKind[])[];

const CHARACTERS = ["cat", "mouse"] as const satisfies readonly CharacterVisual[];
const DIRECTIONS = ["up", "right", "down", "left"] as const satisfies readonly Direction[];
const FRAMES = ["idle", "stepA", "stepB"] as const satisfies readonly SpriteFrame[];
const SCALES = [1, 2] as const satisfies readonly PixelScale[];
const JUMPS = [0, 1, 2, 3, 4] as const;

const ACTOR_PATHS: Readonly<Record<CharacterVisual, string>> = {
  cat: "/assets/pixel/actors/cat.png",
  mouse: "/assets/pixel/actors/mouse.png",
};

const DIRECTION_DELTAS: Readonly<
  Record<Direction, { readonly row: number; readonly col: number }>
> = {
  up: { row: -1, col: 0 },
  right: { row: 0, col: 1 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
};

const SPRITE_CASES = CHARACTERS.flatMap((character) =>
  DIRECTIONS.flatMap((facing, directionRow) =>
    FRAMES.flatMap((frame, frameColumn) =>
      SCALES.map((scale) => ({
        character,
        facing,
        directionRow,
        frame,
        frameColumn,
        scale,
      })),
    ),
  ),
);

const CAPTURE_CASES = SCALES.flatMap((scale) =>
  ([1, 2, 3, 4] as const).map((frame) => ({ frame, scale })),
);

afterEach(cleanup);

describe("Board actor sprite matrix", () => {
  it.each(SPRITE_CASES)(
    "renders $character $facing/$frame at scale $scale from the canonical crop",
    ({ character, facing, directionRow, frame, frameColumn, scale }) => {
      const cellSize = 32 * scale;
      render(
        <Board
          actors={[
            {
              character,
              facing,
              frame,
              position: { row: 1, col: 1 },
            },
          ]}
          scale={scale}
          summary={`${character} ${facing} ${frame}`}
          terrain={FLOOR_3X3}
        />,
      );

      const actor = screen.getByTestId("board-actor");
      expect(actor).toHaveAttribute("data-character", character);
      expect(actor).toHaveStyle({
        gridColumnStart: "2",
        gridRowStart: "2",
        width: `${cellSize}px`,
        height: `${cellSize}px`,
        left: "0px",
        top: "0px",
        backgroundImage: `url("${ACTOR_PATHS[character]}")`,
        backgroundSize: `${96 * scale}px ${128 * scale}px`,
        backgroundPosition: `${-frameColumn * cellSize}px ${-directionRow * cellSize}px`,
      });
    },
  );

  it("renders every movement jump as an exact integer offset in all four directions", () => {
    const initialCharacter = CHARACTERS[0];
    const initialDirection = DIRECTIONS[0];
    const view = render(
      <Board
        actors={[
          {
            character: initialCharacter,
            facing: initialDirection,
            frame: "idle",
            movement: { direction: initialDirection, jump: 0 },
            position: { row: 1, col: 1 },
          },
        ]}
        scale={1}
        summary="integer movement offset"
        terrain={FLOOR_3X3}
      />,
    );

    for (const character of CHARACTERS) {
      for (const scale of SCALES) {
        for (const direction of DIRECTIONS) {
          for (const jump of JUMPS) {
            view.rerender(
              <Board
                actors={[
                  {
                    character,
                    facing: direction,
                    frame: jump === 2 ? "stepB" : jump === 0 || jump === 4 ? "idle" : "stepA",
                    movement: { direction, jump },
                    position: { row: 1, col: 1 },
                  },
                ]}
                scale={scale}
                summary={`${character} ${direction} jump ${jump}`}
                terrain={FLOOR_3X3}
              />,
            );

            const distance = jump * 8 * scale;
            const expectedLeft =
              DIRECTION_DELTAS[direction].col * distance || 0;
            const expectedTop =
              DIRECTION_DELTAS[direction].row * distance || 0;
            const actor = screen.getByTestId("board-actor");

            expect(Number.isInteger(expectedLeft)).toBe(true);
            expect(Number.isInteger(expectedTop)).toBe(true);
            expect(actor).toHaveStyle({
              left: `${expectedLeft}px`,
              top: `${expectedTop}px`,
            });
            expect(Number.parseFloat(actor.style.left)).toBe(expectedLeft);
            expect(Number.parseFloat(actor.style.top)).toBe(expectedTop);
          }
        }
      }
    }
  });
});

describe("Board capture sprite matrix", () => {
  it.each(CAPTURE_CASES)(
    "renders capture frame $frame at scale $scale from the canonical strip",
    ({ frame, scale }) => {
      const cellSize = 32 * scale;
      render(
        <Board
          actors={[
            {
              character: "cat",
              facing: "right",
              frame: "idle",
              position: { row: 1, col: 1 },
            },
            {
              character: "mouse",
              facing: "left",
              frame: "idle",
              position: { row: 1, col: 1 },
            },
          ]}
          capture={{ frame, position: { row: 1, col: 1 } }}
          scale={scale}
          state={frame === 4 ? "captured" : "locked"}
          summary={`capture frame ${frame}`}
          terrain={FLOOR_3X3}
        />,
      );

      expect(screen.queryByTestId("board-actor")).not.toBeInTheDocument();
      expect(screen.getByTestId("board-capture")).toHaveStyle({
        gridColumnStart: "2",
        gridRowStart: "2",
        width: `${cellSize}px`,
        height: `${cellSize}px`,
        backgroundImage: 'url("/assets/pixel/actors/capture.png")',
        backgroundSize: `${128 * scale}px ${32 * scale}px`,
        backgroundPosition: `${-(frame - 1) * cellSize}px 0px`,
      });
    },
  );
});
