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
const SHARED_CELL_OFFSETS = [
  [-0.2, -0.2],
  [0.2, -0.2],
  [-0.2, 0.2],
  [0.2, 0.2],
];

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

function Snake({ points, color }: { points: Point[]; color: string }) {
  const [head] = points;
  const body = `M${points.map((point) => `${point.x} ${point.y}`).join('L')}`;

  return (
    <g class="snake">
      <path d={body} stroke="#1f2b1f" stroke-width="3.8" />
      <path d={body} stroke={color} stroke-width="2.6" />
      <circle cx={head.x} cy={head.y} r="3" fill={color} stroke="#1f2b1f" stroke-width="0.6" />
      <circle cx={head.x - 1.1} cy={head.y - 0.8} r="0.9" fill="#fff" />
      <circle cx={head.x + 1.1} cy={head.y - 0.8} r="0.9" fill="#fff" />
      <circle cx={head.x - 1.1} cy={head.y - 0.7} r="0.45" fill="#141414" />
      <circle cx={head.x + 1.1} cy={head.y - 0.7} r="0.45" fill="#141414" />
      <path d={`M${head.x - 1.2} ${head.y + 0.8}q1.2 1.2 2.4 0`} stroke="#1f2b1f" stroke-width="0.5" />
    </g>
  );
}

type SnakesBoardProps = { size: GameSize; seats?: Seat[]; positions?: number[] };

/**
 * Drawing of a board with its ladders and snakes and, when given, the pawns on their cells. Decorative.
 */
export function SnakesBoard({ size, seats = [], positions = [] }: SnakesBoardProps) {
  const { columns, jumps } = BOARDS[size];
  const side = columns * CELL;
  const toDrawing = (point: Point) => ({ x: point.x * side, y: point.y * side });
  const links = Object.entries(jumps).map(([from, to]) => ({ from: Number(from), to }));
  const ladders = links.filter(({ from, to }) => to > from);
  const snakes = links.filter(({ from, to }) => to < from);

  return (
    <span class="snakes-board" aria-hidden="true">
      <svg viewBox={`0 0 ${side} ${side}`}>
        {Array.from({ length: SNAKES_CELL_COUNTS[size] }, (_, index) => {
          const { row, column } = cellPosition(index + 1, columns);
          return (
            <rect
              key={index}
              x={column * CELL}
              y={(columns - 1 - row) * CELL}
              width={CELL}
              height={CELL}
              fill={CELL_FILLS[index % CELL_FILLS.length]}
            />
          );
        })}
        {ladders.map(({ from, to }) => (
          <Ladder key={from} from={toDrawing(cellCenter(from, columns))} to={toDrawing(cellCenter(to, columns))} />
        ))}
        {snakes.map(({ from, to }, index) => (
          <Snake
            key={from}
            color={SNAKE_COLORS[index % SNAKE_COLORS.length]}
            points={Array.from({ length: SNAKE_SEGMENTS + 1 }, (_, step) =>
              toDrawing(snakePoint(from, to, columns, step / SNAKE_SEGMENTS)),
            )}
          />
        ))}
      </svg>
      {positions.map((cell, index) => {
        const center = cellCenter(cell, columns);
        const isShared = positions.filter((other) => other === cell).length > 1;
        const [offsetX, offsetY] = isShared ? SHARED_CELL_OFFSETS[index] : [0, 0];
        const width = (isShared ? 0.65 : 1) / columns;
        return (
          <span
            key={index}
            class="board-pawn"
            style={{
              left: `${(center.x + offsetX / columns - width / 2) * 100}%`,
              top: `${(center.y + offsetY / columns - width / 2) * 100}%`,
              width: `${width * 100}%`,
              height: `${width * 100}%`,
            }}
          >
            <SeatPawn seat={seats[index]} index={index} />
          </span>
        );
      })}
    </span>
  );
}
