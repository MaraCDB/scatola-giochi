import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { BOARD_DRAWING } from '../../content/farm-boards';
import { GAME_SIZES, SNAKES_CELL_COUNTS, type GameSize, type Seat } from '../../data/model';
import { placePawn, SnakesBoard, type PawnMotion } from './SnakesBoard';

const seats: Seat[] = Array.from({ length: 4 }, () => ({ kind: 'guest', avatar: 'cat', pawn: 'silver-cat' }));

const pawnElements = (container: Element) => [...container.querySelectorAll<HTMLElement>('.board-pawn')];

function renderPawns(positions: number[], motion?: PawnMotion, size: GameSize = 'small') {
  const { container, unmount } = render(<SnakesBoard size={size} seats={seats} positions={positions} motion={motion} />);
  const pawns = pawnElements(container).map(({ style }) => ({
    left: parseFloat(style.left),
    top: parseFloat(style.top),
    size: parseFloat(style.width),
    depth: Number(style.zIndex),
  }));
  unmount();
  return pawns;
}

const CELL_FIVE = { x: 642, y: 936 };

function onCellFive(sideways: number, depth: number, pawnSize: number) {
  return {
    left: (CELL_FIVE.x / BOARD_DRAWING.width + sideways - pawnSize / 2) * 100,
    top: ((CELL_FIVE.y + (depth - 0.82 * pawnSize) * BOARD_DRAWING.width) / BOARD_DRAWING.height) * 100,
    size: pawnSize * 100,
  };
}

function expectSquares(positions: number[], expected: ReturnType<typeof onCellFive>[]) {
  const pawns = renderPawns(positions);
  expect(pawns).toHaveLength(expected.length);
  expected.forEach(({ left, top, size }, index) => {
    expect(pawns[index].left).toBeCloseTo(left);
    expect(pawns[index].top).toBeCloseTo(top);
    expect(pawns[index].size).toBeCloseTo(size);
  });
}

describe('SnakesBoard', () => {
  it.each(GAME_SIZES)('shows the %s board as one drawing', (size) => {
    const { container } = render(<SnakesBoard size={size} />);

    expect(container.querySelectorAll('img[data-kind="board"]')).toHaveLength(1);
  });

  it('stands a lone pawn with its foot on the cell', () => {
    expectSquares([5], [onCellFive(0, 0, 0.1)]);
  });

  it('stands two pawns side by side', () => {
    expectSquares([5, 5], [onCellFive(-0.027, 0, 0.062), onCellFive(0.027, 0, 0.062)]);
  });

  it('stands four pawns in two rows', () => {
    expectSquares(
      [5, 5, 5, 5],
      [
        onCellFive(-0.027, -0.034, 0.062),
        onCellFive(0.027, -0.034, 0.062),
        onCellFive(-0.027, 0.028, 0.062),
        onCellFive(0.027, 0.028, 0.062),
      ],
    );
  });

  it('makes the groups smaller on the large board, but not a lone pawn', () => {
    expect(renderPawns([5, 5], undefined, 'large')[0].size).toBeCloseTo(6.2 * 0.88);
    expect(renderPawns([5], undefined, 'large')[0].size).toBeCloseTo(10);
  });

  it.each(GAME_SIZES)('keeps every pawn inside the %s board, on every cell', (size) => {
    const squares = Array.from({ length: SNAKES_CELL_COUNTS[size] }, (_, index) => index + 1).flatMap((cell) =>
      [1, 2, 3, 4].flatMap((count) => Array.from({ length: count }, (_, place) => placePawn(size, cell, place, count))),
    );
    const heightOfSide = BOARD_DRAWING.width / BOARD_DRAWING.height;

    expect(Math.min(...squares.map(({ left }) => left))).toBeGreaterThanOrEqual(0);
    expect(Math.min(...squares.map(({ top }) => top))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...squares.map(({ left, size: side }) => left + side))).toBeLessThanOrEqual(1);
    expect(Math.max(...squares.map(({ top, size: side }) => top + side * heightOfSide))).toBeLessThanOrEqual(1);
  });

  it('arranges a group by how many pawns it has, not by their seats', () => {
    const place = (cell: number, index: number, count: number) => placePawn('small', cell, index, count).left * 100;
    const lefts = (positions: number[]) => renderPawns(positions).map(({ left }) => left);
    const expectLefts = (positions: number[], expected: number[]) =>
      lefts(positions).forEach((left, index) => expect(left).toBeCloseTo(expected[index]));

    expectLefts([9, 10, 8, 8], [place(9, 0, 1), place(10, 0, 1), place(8, 0, 2), place(8, 1, 2)]);
    expectLefts([9, 8, 8, 8], [place(9, 0, 1), place(8, 0, 3), place(8, 1, 3), place(8, 2, 3)]);
  });

  it('keeps the arriving pawn on the same element and leaves its timing to the stylesheet', () => {
    const board = (motion?: PawnMotion) => (
      <SnakesBoard
        size="small"
        seats={seats}
        positions={[8, 8]}
        motion={motion}
        arrivedSeat={motion ? undefined : 0}
      />
    );
    const { container, rerender } = render(board({ seat: 0, durationMs: 700 }));
    const [mover] = pawnElements(container);
    expect(mover.style.transitionDuration).toBe('700ms');

    rerender(board());

    expect(pawnElements(container)[0]).toBe(mover);
    expect(mover.style.transitionDuration).toBe('');
    expect(parseFloat(mover.style.width)).toBeCloseTo(6.2);
    expect(mover.dataset.arrived).toBe('true');
    expect(Number(mover.style.zIndex)).toBeGreaterThan(Number(pawnElements(container)[1].style.zIndex));
  });

  it('draws the moving pawn alone and does not count it in the group', () => {
    const [mover, first, second] = renderPawns([8, 8, 8], { seat: 0, durationMs: 250 });
    const [alone] = renderPawns([8, 9], { seat: 1, durationMs: 250 });

    expect(mover.size).toBeCloseTo(10);
    expect(first.size).toBeCloseTo(6.2);
    expect(second.size).toBeCloseTo(6.2);
    expect(alone.size).toBeCloseTo(10);
  });

  const depths = (positions: number[], motion?: PawnMotion) => renderPawns(positions, motion).map(({ depth }) => depth);

  it('paints the pawn that stands lower above the one further back, whatever their seats', () => {
    const [lower, higher] = depths([8, 9]);
    const [higherFirst, lowerSecond] = depths([9, 8]);

    expect(lower).toBeGreaterThan(higher);
    expect(lowerSecond).toBeGreaterThan(higherFirst);
  });

  it('compares the feet of a lone pawn and of a pair, not their upper edges', () => {
    const [lone, ...pair] = depths([5, 4, 4]);

    expect(lone).toBeGreaterThan(Math.max(...pair));
  });

  it.each([3, 4])('paints the front row of %i pawns in one cell above the back row', (count) => {
    const [firstBack, secondBack, ...front] = depths(Array(count).fill(5));

    expect(front).toHaveLength(count - 2);
    expect(Math.min(...front)).toBeGreaterThan(Math.max(firstBack, secondBack));
  });

  it('paints the moving pawn above a pawn that stands lower', () => {
    const [mover, lower] = depths([9, 8], { seat: 0, durationMs: 250 });

    expect(mover).toBeGreaterThan(lower);
  });
});
