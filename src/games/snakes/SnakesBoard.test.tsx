import { render } from '@testing-library/preact';
import type { ComponentChildren } from 'preact';
import { describe, expect, it } from 'vitest';
import { BOARD_DRAWING } from '../../content/farm-boards';
import { GAME_SIZES, SNAKES_CELL_COUNTS, type GameSize, type Seat } from '../../data/model';
import { createStore } from '../../data/store';
import { StoreContext } from '../../data/store-context';
import { placeOnCell, type PawnMotion } from '../shared/PathBoard';
import { boardShape } from './path';
import { SnakesBoard } from './SnakesBoard';

const seats: Seat[] = Array.from({ length: 4 }, () => ({ kind: 'guest', avatar: 'cat', pawn: 'silver-cat' }));

const store = createStore(null);
const wrapper = ({ children }: { children: ComponentChildren }) => (
  <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
);

const pawnElements = (container: Element) => [...container.querySelectorAll<HTMLElement>('.board-pawn')];

function renderPawns(positions: number[], motion?: PawnMotion, size: GameSize = 'small') {
  const { container, unmount } = render(<SnakesBoard size={size} seats={seats} positions={positions} motion={motion} />, {
    wrapper,
  });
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

describe('SnakesBoard', () => {
  it.each(GAME_SIZES)('shows the %s board as one drawing', (size) => {
    const { container } = render(<SnakesBoard size={size} />);

    expect(container.querySelectorAll('img[data-kind="board"]')).toHaveLength(1);
  });

  it('stands a lone pawn with its foot on the cell', () => {
    const [pawn] = renderPawns([5]);

    expect(pawn.left).toBeCloseTo((CELL_FIVE.x / BOARD_DRAWING.width - 0.05) * 100);
    expect(pawn.top).toBeCloseTo(((CELL_FIVE.y - 0.082 * BOARD_DRAWING.width) / BOARD_DRAWING.height) * 100);
    expect(pawn.size).toBeCloseTo(10);
  });

  it('makes the discs smaller on the large board, but not a lone pawn', () => {
    expect(renderPawns([5, 5], undefined, 'large')[0].size).toBeCloseTo(5.4 * 0.88);
    expect(renderPawns([5], undefined, 'large')[0].size).toBeCloseTo(10);
  });

  it.each(GAME_SIZES)('keeps every pawn and disc inside the %s board, on every cell', (size) => {
    const shape = boardShape(size);
    const squares = Array.from({ length: SNAKES_CELL_COUNTS[size] }, (_, index) => index + 1).flatMap((cell) =>
      [1, 2, 3, 4].flatMap((count) => Array.from({ length: count }, (_, place) => placeOnCell(shape, cell, place, count))),
    );

    expect(Math.min(...squares.map(({ left }) => left))).toBeGreaterThanOrEqual(0);
    expect(Math.min(...squares.map(({ top }) => top))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...squares.map(({ left, size: side }) => left + side))).toBeLessThanOrEqual(1);
    expect(Math.max(...squares.map(({ top, size: side }) => top + side * shape.widthToHeight))).toBeLessThanOrEqual(1);
  });

  it('arranges a group by how many pawns it has, not by their seats', () => {
    const place = (cell: number, index: number, count: number) =>
      placeOnCell(boardShape('small'), cell, index, count).left * 100;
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
    const { container, rerender } = render(board({ seat: 0, durationMs: 700 }), { wrapper });
    const [mover] = pawnElements(container);
    expect(mover.style.transitionDuration).toBe('700ms');

    rerender(board());

    expect(pawnElements(container)[0]).toBe(mover);
    expect(mover.style.transitionDuration).toBe('');
    expect(parseFloat(mover.style.width)).toBeCloseTo(5.4);
    expect(mover.querySelector('.seat-disc')).not.toBeNull();
    expect(mover.dataset.arrived).toBe('true');
    expect(Number(mover.style.zIndex)).toBeGreaterThan(Number(pawnElements(container)[1].style.zIndex));
  });

  it('draws the moving pawn alone and does not count it in the group', () => {
    const [mover, first, second] = renderPawns([8, 8, 8], { seat: 0, durationMs: 250 });
    const [alone] = renderPawns([8, 9], { seat: 1, durationMs: 250 });

    expect(mover.size).toBeCloseTo(10);
    expect(first.size).toBeCloseTo(5.4);
    expect(second.size).toBeCloseTo(5.4);
    expect(alone.size).toBeCloseTo(10);
  });

  const depths = (positions: number[], motion?: PawnMotion) => renderPawns(positions, motion).map(({ depth }) => depth);

  it('paints the pawn that stands lower above the one further back, whatever their seats', () => {
    const [lower, higher] = depths([8, 9]);
    const [higherFirst, lowerSecond] = depths([9, 8]);

    expect(lower).toBeGreaterThan(higher);
    expect(lowerSecond).toBeGreaterThan(higherFirst);
  });

  it('compares the foot of a lone pawn with the centres of two discs, not their upper edges', () => {
    const [lone, ...pair] = depths([3, 2, 2]);

    expect(lone).toBeGreaterThan(Math.max(...pair));
  });

  it.each([3, 4])('paints the front row of %i discs in one cell above the back row', (count) => {
    const [firstBack, secondBack, ...front] = depths(Array(count).fill(5));

    expect(front).toHaveLength(count - 2);
    expect(Math.min(...front)).toBeGreaterThan(Math.max(firstBack, secondBack));
  });

  it('paints the moving pawn above a pawn that stands lower', () => {
    const [mover, lower] = depths([9, 8], { seat: 0, durationMs: 250 });

    expect(mover).toBeGreaterThan(lower);
  });
});
