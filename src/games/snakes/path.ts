import { BOARD_DRAWING, FARM_BOARDS, type DrawingPoint } from '../../content/farm-boards';
import type { GameSize } from '../../data/model';
import type { PathBoardShape, Point } from '../shared/PathBoard';

const PAWN_SIZE = 0.1;

const toFraction = (x: number, y: number): Point => ({ x: x / BOARD_DRAWING.width, y: y / BOARD_DRAWING.height });

/**
 * Returns where a pawn stands on a cell, numbered from 1, in fractions of the width and height of the board picture.
 */
export function cellCenter(size: GameSize, cell: number): Point {
  return toFraction(...FARM_BOARDS[size].cells[cell - 1]);
}

/**
 * Returns the point at `t`, from 0 to 1, of the ladder or slide starting on `from`, in fractions of the board picture.
 * The pawn moves at a constant speed, measured in pixels of the drawing, through the bends of the jump.
 */
export function jumpPoint(size: GameSize, from: number, t: number): Point {
  const { cells, jumps, bends } = FARM_BOARDS[size];
  const line: DrawingPoint[] = [cells[from - 1], ...(bends[from] ?? []), cells[jumps[from] - 1]];
  const lengths = line.slice(1).map(([x, y], index) => Math.hypot(x - line[index][0], y - line[index][1]));
  let remaining = t * lengths.reduce((total, length) => total + length, 0);
  let segment = 0;
  while (segment < lengths.length - 1 && remaining > lengths[segment]) remaining -= lengths[segment++];
  const share = remaining / lengths[segment];
  const [startX, startY] = line[segment];
  const [endX, endY] = line[segment + 1];
  return toFraction(startX + (endX - startX) * share, startY + (endY - startY) * share);
}

/**
 * Returns the geometry of the board of a size, for the shared path board.
 */
export function boardShape(size: GameSize): PathBoardShape {
  const { jumps, groupScale } = FARM_BOARDS[size];
  return {
    widthToHeight: BOARD_DRAWING.width / BOARD_DRAWING.height,
    cellWidth: PAWN_SIZE * groupScale,
    pawnSize: PAWN_SIZE,
    footDrop: 0,
    cellCenter: (cell) => cellCenter(size, cell),
    jumpPoint: (from, t) => jumpPoint(size, from, t),
    isClimbing: (from) => jumps[from] > from,
  };
}
