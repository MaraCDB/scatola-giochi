import { useLayoutEffect, useRef } from 'preact/hooks';
import { BOARDS } from '../../content/boards';
import { SNAKES_CELL_COUNTS, type GameSize, type Seat } from '../../data/model';
import { SeatPawn } from '../shared/SeatPawn';
import { cellCenter, cellPosition, snakePoint, type Point } from './geometry';
import './snakes-board.css';

const CELL = 10;
const CELL_FILLS = ['#fff6dc', '#ffd98a', '#bfe3f5', '#cdebb4'];
const SNAKE_COLORS = ['#4caf50', '#8e6cc8', '#ef8a2b'];
const SNAKE_SEGMENTS = 24;
const LADDER_HALF_WIDTH = 0.22 * CELL;
const RUNG_SPACING = 0.45 * CELL;
const MIN_RUNGS = 3;
const HEAD_SHIFT = 0.09 * CELL;
const LONE_PAWN_SIZE = 1;
const SHARED_PAWN_SIZE = 0.6;
const SHARED_SIDE_OFFSET = 0.248;
const FRONT_ROW_OFFSET = 0.195;
const BACK_ROW_OFFSET = -0.4;
const LONE_OFFSETS = [[0, 0]];
const PAIR_OFFSETS = [
  [-SHARED_SIDE_OFFSET, FRONT_ROW_OFFSET],
  [SHARED_SIDE_OFFSET, FRONT_ROW_OFFSET],
];
const GRID_OFFSETS = [
  [-SHARED_SIDE_OFFSET, BACK_ROW_OFFSET],
  [SHARED_SIDE_OFFSET, BACK_ROW_OFFSET],
  [-SHARED_SIDE_OFFSET, FRONT_ROW_OFFSET],
  [SHARED_SIDE_OFFSET, FRONT_ROW_OFFSET],
];
const SLIDE_KEYFRAMES = 16;
const SLIDE_SETTLE_MS = 50;

function Ladder({ from, to }: { from: Point; to: Point }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const side = { x: (-dy / length) * LADDER_HALF_WIDTH, y: (dx / length) * LADDER_HALF_WIDTH };
  const gapCount = Math.max(MIN_RUNGS + 1, Math.floor(length / RUNG_SPACING));
  const rails = [1, -1].map((sign) => `M${from.x + sign * side.x} ${from.y + sign * side.y}l${dx} ${dy}`);
  const rungs = Array.from({ length: gapCount - 1 }, (_, index) => {
    const t = (index + 1) / gapCount;
    return `M${from.x + dx * t + side.x} ${from.y + dy * t + side.y}l${-2 * side.x} ${-2 * side.y}`;
  });

  return <path class="ladder" d={[...rails, ...rungs].join('')} />;
}

function SnakeBody({ points, color }: { points: Point[]; color: string }) {
  const body = `M${points.map((point) => `${point.x} ${point.y}`).join('L')}`;

  return (
    <g class="snake snake-body">
      <path d={body} stroke="#1f2b1f" stroke-width="3.8" />
      <path d={body} stroke={color} stroke-width="2.6" />
    </g>
  );
}

function SnakeHead({ head, color }: { head: Point; color: string }) {
  return (
    <g class="snake snake-head">
      <circle cx={head.x} cy={head.y} r="2.6" fill={color} stroke="#1f2b1f" stroke-width="0.6" />
      <circle cx={head.x - 1.1} cy={head.y - 0.8} r="0.9" fill="#fff" />
      <circle cx={head.x + 1.1} cy={head.y - 0.8} r="0.9" fill="#fff" />
      <circle cx={head.x - 1.1} cy={head.y - 0.7} r="0.45" fill="#141414" />
      <circle cx={head.x + 1.1} cy={head.y - 0.7} r="0.45" fill="#141414" />
      <path d={`M${head.x - 1.2} ${head.y + 0.8}q1.2 1.2 2.4 0`} stroke="#1f2b1f" stroke-width="0.5" />
    </g>
  );
}

type PawnPlacement = { left: number; top: number; size: number };

const keepOnBoard = (center: number, reach: number) => Math.min(Math.max(center, reach), 1 - reach);

/**
 * Square of a pawn in fractions of the board, given its place among the pawns that share its cell. Two stand side by
 * side, three or four in two rows, and every base stays inside the cell while the figures of the back row rise above it.
 */
function placePawn(cell: number, columns: number, place: number, groupSize: number): PawnPlacement {
  const center = cellCenter(cell, columns);
  const isAlone = groupSize === 1;
  const size = (isAlone ? LONE_PAWN_SIZE : SHARED_PAWN_SIZE) / columns;
  const offsets = isAlone ? LONE_OFFSETS : groupSize === 2 ? PAIR_OFFSETS : GRID_OFFSETS;
  const [offsetX, offsetY] = offsets[place].map((offset) => offset / columns);
  return { left: center.x + offsetX - size / 2, top: center.y + offsetY - size / 2, size };
}

const toPercent = (fraction: number) => `${fraction * 100}%`;

export type PawnMotion = { seat: number; durationMs: number; snake?: { head: number; tail: number } };

type BoardPawnProps = {
  seat: Seat;
  index: number;
  cell: number;
  columns: number;
  placement: PawnPlacement;
  motion?: PawnMotion;
  hasArrived: boolean;
};

function BoardPawn({ seat, index, cell, columns, placement, motion, hasArrived }: BoardPawnProps) {
  const element = useRef<HTMLSpanElement>(null);
  const head = motion?.snake?.head;
  const tail = motion?.snake?.tail;
  const durationMs = motion?.durationMs;

  useLayoutEffect(() => {
    if (head === undefined || tail === undefined || durationMs === undefined) return;
    const { size } = placement;
    const keyframes = Array.from({ length: SLIDE_KEYFRAMES + 1 }, (_, step) => {
      const point = snakePoint(head, tail, columns, step / SLIDE_KEYFRAMES);
      return {
        left: toPercent(keepOnBoard(point.x, size / 2) - size / 2),
        top: toPercent(keepOnBoard(point.y, size / 2) - size / 2),
      };
    });
    const slide = element.current?.animate?.(keyframes, { duration: durationMs - SLIDE_SETTLE_MS, easing: 'ease-in' });
    return () => slide?.cancel();
  }, [head, tail]);

  return (
    <span
      ref={element}
      class="board-pawn"
      data-cell={cell}
      data-moving={motion ? true : undefined}
      data-sliding={motion?.snake ? true : undefined}
      data-arrived={hasArrived ? true : undefined}
      style={{
        left: toPercent(placement.left),
        top: toPercent(placement.top),
        width: toPercent(placement.size),
        height: toPercent(placement.size),
        transitionDuration: motion ? `${motion.durationMs}ms` : undefined,
      }}
    >
      <SeatPawn seat={seat} index={index} picture="pawn" />
    </span>
  );
}

type SnakesBoardProps = {
  size: GameSize;
  seats?: Seat[];
  positions?: number[];
  numbered?: boolean;
  motion?: PawnMotion;
  arrivedSeat?: number;
};

/**
 * Drawing of a board with its ladders and snakes and, when given, the cell numbers and the pawns on their cells.
 * The pawn of `motion` is drawn alone, above the others. Decorative.
 */
export function SnakesBoard({ size, seats = [], positions = [], numbered, motion, arrivedSeat }: SnakesBoardProps) {
  const { columns, jumps } = BOARDS[size];
  const side = columns * CELL;
  const toDrawing = (point: Point) => ({ x: point.x * side, y: point.y * side });
  const links = Object.entries(jumps).map(([from, to]) => ({ from: Number(from), to }));
  const ladders = links.filter(({ from, to }) => to > from);
  const snakes = links
    .filter(({ from, to }) => to < from)
    .map(({ from, to }, index) => {
      const [start, ...rest] = Array.from({ length: SNAKE_SEGMENTS + 1 }, (_, step) =>
        toDrawing(snakePoint(from, to, columns, step / SNAKE_SEGMENTS)),
      );
      const head = { x: start.x + HEAD_SHIFT, y: start.y + HEAD_SHIFT };
      return { from, head, points: [head, ...rest], color: SNAKE_COLORS[index % SNAKE_COLORS.length] };
    });
  const cells = Array.from({ length: SNAKES_CELL_COUNTS[size] }, (_, index) => {
    const { row, column } = cellPosition(index + 1, columns);
    return { number: index + 1, x: column * CELL, y: (columns - 1 - row) * CELL };
  });
  const groupOf = (index: number) =>
    index === motion?.seat
      ? [index]
      : positions.flatMap((cell, seat) => (cell === positions[index] && seat !== motion?.seat ? [seat] : []));

  return (
    <span class="snakes-board" aria-hidden="true">
      <svg viewBox={`0 0 ${side} ${side}`}>
        {cells.map(({ number, x, y }) => (
          <rect
            key={number}
            x={x}
            y={y}
            width={CELL}
            height={CELL}
            fill={CELL_FILLS[(number - 1) % CELL_FILLS.length]}
          />
        ))}
        {ladders.map(({ from, to }) => (
          <Ladder key={from} from={toDrawing(cellCenter(from, columns))} to={toDrawing(cellCenter(to, columns))} />
        ))}
        {snakes.map(({ from, points, color }) => (
          <SnakeBody key={from} points={points} color={color} />
        ))}
        {snakes.map(({ from, head, color }) => (
          <SnakeHead key={from} head={head} color={color} />
        ))}
        {numbered &&
          cells.map(({ number, x, y }) => (
            <text key={number} class="cell-number" x={x + 0.6} y={y + 3.8}>
              {number}
            </text>
          ))}
      </svg>
      {positions.map((cell, index) => {
        const group = groupOf(index);
        return (
          <BoardPawn
            key={index}
            seat={seats[index]}
            index={index}
            cell={cell}
            columns={columns}
            placement={placePawn(cell, columns, group.indexOf(index), group.length)}
            motion={index === motion?.seat ? motion : undefined}
            hasArrived={index === arrivedSeat}
          />
        );
      })}
    </span>
  );
}
