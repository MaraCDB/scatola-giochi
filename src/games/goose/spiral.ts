import type { DrawingPoint } from '../../content/farm-boards';
import { GOOSE_BOARDS, GOOSE_DRAWING } from '../../content/goose-boards';
import { GOOSE_CELL_COUNTS, type GameSize } from '../../data/model';
import type { PathBoardShape } from '../shared/PathBoard';

const CENTER_X = 441;
const CENTER_Y = 572;
const OUTER_RADIUS_X = 385;
const OUTER_RADIUS_Y = 500;
const CELL_INSET = 1.5;
const LENGTH_SAMPLES = 6000;
const EDGE_SEGMENTS = 8;
const PAWN_SCALE = 1.02;
const FOOT_DROP_SCALE = 0.3;

export interface GooseCell {
  center: DrawingPoint;
  outline: string;
}

type Spiral = (angle: number, offset?: number) => DrawingPoint;

function spiral(cellWidth: number): Spiral {
  return (angle, offset = 0) => {
    const shrink = cellWidth / 2 + (cellWidth * angle) / (2 * Math.PI) - offset;
    return [CENTER_X - (OUTER_RADIUS_X - shrink) * Math.sin(angle), CENTER_Y + (OUTER_RADIUS_Y - shrink) * Math.cos(angle)];
  };
}

const distance = ([startX, startY]: DrawingPoint, [endX, endY]: DrawingPoint) => Math.hypot(endX - startX, endY - startY);

function cellEdges(at: Spiral, endAngle: number, cellCount: number): number[] {
  const angleAt = (sample: number) => (endAngle * sample) / LENGTH_SAMPLES;
  const lengths = [0];
  for (let sample = 1; sample <= LENGTH_SAMPLES; sample++) {
    lengths.push(lengths[sample - 1] + distance(at(angleAt(sample - 1)), at(angleAt(sample))));
  }
  const cellLength = lengths[LENGTH_SAMPLES] / cellCount;
  let sample = 0;
  return Array.from({ length: cellCount + 1 }, (_, edge) => {
    while (sample < LENGTH_SAMPLES && lengths[sample] < edge * cellLength) sample++;
    return angleAt(sample);
  });
}

function cellShape(at: Spiral, from: number, to: number, cellWidth: number): GooseCell {
  const half = cellWidth / 2 - CELL_INSET;
  const margin = (CELL_INSET / distance(at(from), at(to))) * (to - from);
  const angles = Array.from(
    { length: EDGE_SEGMENTS + 1 },
    (_, step) => from + margin + ((to - from - 2 * margin) * step) / EDGE_SEGMENTS,
  );
  const corners = [...angles.map((angle) => at(angle, half)), ...[...angles].reverse().map((angle) => at(angle, -half))];
  return {
    center: at((from + to) / 2),
    outline: `M${corners.map((point) => point.map((value) => value.toFixed(1)).join(' ')).join('L')}Z`,
  };
}

const cellsBySize = new Map<GameSize, readonly GooseCell[]>();

/**
 * Returns the cells of the goose board of a size, from the first to the last, in pixels of the drawing: they follow a
 * spiral from the bottom inwards and all have the same length along it.
 */
export function gooseCells(size: GameSize): readonly GooseCell[] {
  let cells = cellsBySize.get(size);
  if (!cells) {
    const { turns, cellWidth } = GOOSE_BOARDS[size];
    const at = spiral(cellWidth);
    const edges = cellEdges(at, turns * 2 * Math.PI, GOOSE_CELL_COUNTS[size]);
    cells = edges.slice(1).map((to, index) => cellShape(at, edges[index], to, cellWidth));
    cellsBySize.set(size, cells);
  }
  return cells;
}

/**
 * Returns the geometry of the goose board of a size, for the shared path board.
 */
export function gooseShape(size: GameSize): PathBoardShape {
  const cellWidth = GOOSE_BOARDS[size].cellWidth / GOOSE_DRAWING.width;
  return {
    widthToHeight: GOOSE_DRAWING.width / GOOSE_DRAWING.height,
    cellWidth,
    pawnSize: PAWN_SCALE * cellWidth,
    footDrop: FOOT_DROP_SCALE * cellWidth,
    cellCenter: (cell) => {
      const [x, y] = gooseCells(size)[cell - 1].center;
      return { x: x / GOOSE_DRAWING.width, y: y / GOOSE_DRAWING.height };
    },
  };
}
