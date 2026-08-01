import { Board } from "@/components/game/board";
import type { LevelDefinition } from "@/lib/game";
import type { PixelScale } from "@/lib/visual";

import { createPlayBoardProps } from "./play-board-adapter";
import type { PlaySession } from "./play-session";

export interface PlayBoardProps {
  levels: readonly LevelDefinition[];
  session: PlaySession;
  scale: PixelScale;
  className?: string;
}

export function PlayBoard(props: PlayBoardProps) {
  return <Board {...createPlayBoardProps(props)} />;
}
