import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { TEXT } from '../../content/text.it';
import type { Seat } from '../../data/model';
import { SeatDisc } from './SeatDisc';
import { SeatPawn } from './SeatPawn';
import './path-board.css';
import './resting-mark.css';

export interface Point {
  x: number;
  y: number;
}

/**
 * Geometry of an illustrated path. Sizes are fractions of the width of the board, points are fractions of its width and
 * of its height. `cellWidth` is the unit of the discs, `pawnSize` the side of a lone pawn, `footDrop` how far below the
 * centre of a cell the foot of a lone pawn stands.
 */
export interface PathBoardShape {
  widthToHeight: number;
  cellWidth: number;
  pawnSize: number;
  footDrop: number;
  cellCenter(cell: number): Point;
  jumpPoint?(from: number, t: number): Point;
  isClimbing?(from: number): boolean;
}

export type PawnMotion = { seat: number; durationMs: number; jumpFrom?: number };

const FOOT_POSITION = 0.82;
const DISC_SIZE = 0.54;
const RESTING_TEXT_SIZE = 0.26;
const DISC_PLACES: Readonly<Record<number, readonly (readonly [x: number, y: number])[]>> = {
  2: [[-0.2, -0.12], [0.2, 0.12]],
  3: [[-0.21, -0.17], [0.21, -0.17], [0, 0.19]],
  4: [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]],
};
const JUMP_KEYFRAMES = 16;
const JUMP_SETTLE_MS = 50;
const DEPTH_STEPS = 1000;
const TOP_DEPTH = DEPTH_STEPS + 1;

function cornerOfPawn({ x, y }: Point, { pawnSize, footDrop, widthToHeight }: PathBoardShape) {
  const foot = y + footDrop * widthToHeight;
  return { left: x - pawnSize / 2, top: foot - FOOT_POSITION * pawnSize * widthToHeight, foot };
}

/**
 * Square of a seat on a cell, given its place among the seats that share it: `left` and `size` in fractions of the width
 * of the board, `top` in fractions of its height. A lone seat stands as a pawn with its foot on the cell, two to four
 * are discs centred around it. `depth` grows as the foot of the pawn, or the centre of the disc, is lower on the board.
 */
export function placeOnCell(shape: PathBoardShape, cell: number, place: number, groupSize: number) {
  const center = shape.cellCenter(cell);
  if (groupSize === 1) {
    const { left, top, foot } = cornerOfPawn(center, shape);
    return { left, top, size: shape.pawnSize, depth: Math.round(foot * DEPTH_STEPS) };
  }
  const [offsetX, offsetY] = DISC_PLACES[groupSize][place];
  const size = DISC_SIZE * shape.cellWidth;
  const middle = center.y + offsetY * shape.cellWidth * shape.widthToHeight;
  return {
    left: center.x + offsetX * shape.cellWidth - size / 2,
    top: middle - (size / 2) * shape.widthToHeight,
    size,
    depth: Math.round(middle * DEPTH_STEPS),
  };
}

const toPercent = (fraction: number) => `${fraction * 100}%`;

type BoardPawnProps = {
  shape: PathBoardShape;
  seats: Seat[];
  index: number;
  cell: number;
  place: number;
  groupSize: number;
  motion?: PawnMotion;
  hasArrived: boolean;
  isResting?: boolean;
};

function BoardPawn({ shape, seats, index, cell, place, groupSize, motion, hasArrived, isResting }: BoardPawnProps) {
  const element = useRef<HTMLSpanElement>(null);
  const jumpFrom = shape.jumpPoint ? motion?.jumpFrom : undefined;
  const durationMs = motion?.durationMs;
  const placement = placeOnCell(shape, cell, place, groupSize);
  const showsRestingMark = isResting && groupSize === 1;

  useLayoutEffect(() => {
    if (jumpFrom === undefined || durationMs === undefined) return;
    const keyframes = Array.from({ length: JUMP_KEYFRAMES + 1 }, (_, step) => {
      const { left, top } = cornerOfPawn(shape.jumpPoint!(jumpFrom, step / JUMP_KEYFRAMES), shape);
      return { left: toPercent(left), top: toPercent(top) };
    });
    const jump = element.current?.animate?.(keyframes, {
      duration: durationMs - JUMP_SETTLE_MS,
      easing: shape.isClimbing?.(jumpFrom) ? 'linear' : 'ease-in',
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
      data-resting={showsRestingMark ? true : undefined}
      style={{
        left: toPercent(placement.left),
        top: toPercent(placement.top),
        width: toPercent(placement.size),
        zIndex: motion || hasArrived ? TOP_DEPTH : placement.depth,
        transitionDuration: motion ? `${motion.durationMs}ms` : undefined,
      }}
    >
      {groupSize === 1 ? (
        <SeatPawn seat={seats[index]} index={index} picture="pawn" />
      ) : (
        <SeatDisc seats={seats} index={index} />
      )}
      {showsRestingMark && (
        <span
          class="resting-mark"
          style={{ '--resting-size': `${((RESTING_TEXT_SIZE * shape.cellWidth) / shape.pawnSize) * 100}cqi` }}
        >
          {TEXT.restingMark}
        </span>
      )}
    </span>
  );
}

type PathBoardProps = {
  shape: PathBoardShape;
  children: ComponentChildren;
  seats?: Seat[];
  positions?: number[];
  motion?: PawnMotion;
  arrivedSeat?: number;
  restingSeats?: boolean[];
};

/**
 * Drawing of a path, given as children, and the players on its cells: a whole pawn when alone on a cell, a disc with the
 * initial when the cell is shared. The pawn of `motion` is drawn whole, above the others, and leaves the group of its
 * cell. A whole pawn of `restingSeats` has a sleeping mark beside it. Discs need the store, for the names of the
 * profiles. Decorative.
 */
export function PathBoard({ shape, children, seats = [], positions = [], motion, arrivedSeat, restingSeats }: PathBoardProps) {
  const groupOf = (index: number) =>
    index === motion?.seat
      ? [index]
      : positions.flatMap((cell, seat) => (cell === positions[index] && seat !== motion?.seat ? [seat] : []));

  return (
    <span class="path-board" aria-hidden="true" style={{ '--board-ratio': shape.widthToHeight }}>
      {children}
      {positions.map((cell, index) => {
        const group = groupOf(index);
        return (
          <BoardPawn
            key={index}
            shape={shape}
            seats={seats}
            index={index}
            cell={cell}
            place={group.indexOf(index)}
            groupSize={group.length}
            motion={index === motion?.seat ? motion : undefined}
            hasArrived={index === arrivedSeat}
            isResting={restingSeats?.[index]}
          />
        );
      })}
    </span>
  );
}
