import { useLayoutEffect, useRef } from 'preact/hooks';
import { BOARD_DRAWING, FARM_BOARDS } from '../../content/farm-boards';
import type { GameSize, Seat } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { SeatPawn } from '../shared/SeatPawn';
import { cellCenter, jumpPoint, type Point } from './path';
import './snakes-board.css';

const LONE_PAWN_SIZE = 0.1;
const SHARED_PAWN_SIZE = 0.062;
const SHARED_SIDE_OFFSET = 0.027;
const BACK_ROW_OFFSET = -0.034;
const FRONT_ROW_OFFSET = 0.028;
const FOOT_LIFT = 0.32;
const WIDTH_TO_HEIGHT = BOARD_DRAWING.width / BOARD_DRAWING.height;
const LONE_OFFSETS = [[0, 0]];
const PAIR_OFFSETS = [
  [-SHARED_SIDE_OFFSET, 0],
  [SHARED_SIDE_OFFSET, 0],
];
const GRID_OFFSETS = [
  [-SHARED_SIDE_OFFSET, BACK_ROW_OFFSET],
  [SHARED_SIDE_OFFSET, BACK_ROW_OFFSET],
  [-SHARED_SIDE_OFFSET, FRONT_ROW_OFFSET],
  [SHARED_SIDE_OFFSET, FRONT_ROW_OFFSET],
];
const JUMP_KEYFRAMES = 16;
const JUMP_SETTLE_MS = 50;
const DEPTH_STEPS = 1000;
const MOVING_PAWN_DEPTH = DEPTH_STEPS + 1;

function cornerOfPawn({ x, y }: Point, pawnSize: number): { left: number; top: number } {
  return { left: x - pawnSize / 2, top: y - (FOOT_LIFT + 0.5) * pawnSize * WIDTH_TO_HEIGHT };
}

/**
 * Square of a pawn, given its place among the pawns that share its cell: `left` and `size` in fractions of the width of
 * the board, `top` in fractions of its height. Two stand side by side, three or four in two rows. `depth` grows as the
 * foot stands lower on the picture.
 */
export function placePawn(size: GameSize, cell: number, place: number, groupSize: number) {
  const isAlone = groupSize === 1;
  const scale = isAlone ? 1 : FARM_BOARDS[size].groupScale;
  const pawnSize = (isAlone ? LONE_PAWN_SIZE : SHARED_PAWN_SIZE) * scale;
  const offsets = isAlone ? LONE_OFFSETS : groupSize === 2 ? PAIR_OFFSETS : GRID_OFFSETS;
  const [offsetX, offsetY] = offsets[place];
  const center = cellCenter(size, cell);
  const foot = { x: center.x + offsetX * scale, y: center.y + offsetY * scale * WIDTH_TO_HEIGHT };
  return { ...cornerOfPawn(foot, pawnSize), size: pawnSize, depth: Math.round(foot.y * DEPTH_STEPS) };
}

const toPercent = (fraction: number) => `${fraction * 100}%`;

export type PawnMotion = { seat: number; durationMs: number; jumpFrom?: number };

type BoardPawnProps = {
  size: GameSize;
  seat: Seat;
  index: number;
  cell: number;
  placement: ReturnType<typeof placePawn>;
  motion?: PawnMotion;
  hasArrived: boolean;
};

function BoardPawn({ size, seat, index, cell, placement, motion, hasArrived }: BoardPawnProps) {
  const element = useRef<HTMLSpanElement>(null);
  const jumpFrom = motion?.jumpFrom;
  const durationMs = motion?.durationMs;

  useLayoutEffect(() => {
    if (jumpFrom === undefined || durationMs === undefined) return;
    const keyframes = Array.from({ length: JUMP_KEYFRAMES + 1 }, (_, step) => {
      const { left, top } = cornerOfPawn(jumpPoint(size, jumpFrom, step / JUMP_KEYFRAMES), LONE_PAWN_SIZE);
      return { left: toPercent(left), top: toPercent(top) };
    });
    const isClimbing = FARM_BOARDS[size].jumps[jumpFrom] > jumpFrom;
    const jump = element.current?.animate?.(keyframes, {
      duration: durationMs - JUMP_SETTLE_MS,
      easing: isClimbing ? 'linear' : 'ease-in',
    });
    return () => jump?.cancel();
  }, [jumpFrom]);

  return (
    <span
      ref={element}
      class="board-pawn"
      data-cell={cell}
      data-moving={motion ? true : undefined}
      data-jumping={jumpFrom === undefined ? undefined : true}
      data-arrived={hasArrived ? true : undefined}
      style={{
        left: toPercent(placement.left),
        top: toPercent(placement.top),
        width: toPercent(placement.size),
        zIndex: motion ? MOVING_PAWN_DEPTH : placement.depth,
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
  motion?: PawnMotion;
  arrivedSeat?: number;
};

/**
 * Illustrated board of a size and, when given, the pawns on their cells. The pawn of `motion` is drawn alone, above the
 * others. Decorative.
 */
export function SnakesBoard({ size, seats = [], positions = [], motion, arrivedSeat }: SnakesBoardProps) {
  const groupOf = (index: number) =>
    index === motion?.seat
      ? [index]
      : positions.flatMap((cell, seat) => (cell === positions[index] && seat !== motion?.seat ? [seat] : []));

  return (
    <span class="snakes-board" aria-hidden="true">
      <Artwork kind="board" id={FARM_BOARDS[size].picture} />
      {positions.map((cell, index) => {
        const group = groupOf(index);
        return (
          <BoardPawn
            key={index}
            size={size}
            seat={seats[index]}
            index={index}
            cell={cell}
            placement={placePawn(size, cell, group.indexOf(index), group.length)}
            motion={index === motion?.seat ? motion : undefined}
            hasArrived={index === arrivedSeat}
          />
        );
      })}
    </span>
  );
}
