import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { BOARDS } from '../../content/boards';
import { GAME_SIZES, SNAKES_CELL_COUNTS, type GameSize, type Seat } from '../../data/model';
import { cellCenter, cellPosition } from './geometry';
import { SnakesBoard, type PawnMotion } from './SnakesBoard';

const RAILS_PER_LADDER = 2;
const CELL_PERCENT = 100 / 6;
/** Half width of the widest round base, as a share of the side of a pawn. */
const WIDEST_BASE_HALF = 44.3 / 106;

const seats: Seat[] = Array.from({ length: 4 }, () => ({ kind: 'guest', avatar: 'cat', pawn: 'silver-cat' }));

const pawnElements = (container: Element) => [...container.querySelectorAll<HTMLElement>('.board-pawn')];

function renderPawns(positions: number[], motion?: PawnMotion, size: GameSize = 'small') {
  const { container, unmount } = render(<SnakesBoard size={size} seats={seats} positions={positions} motion={motion} />);
  const pawns = pawnElements(container).map(({ style }) => ({
    left: parseFloat(style.left),
    top: parseFloat(style.top),
    size: parseFloat(style.width),
  }));
  unmount();
  return pawns;
}

/** Pawn centres measured from the centre of their cell, in cells. */
function offsetsInCells(positions: number[], size: GameSize = 'small') {
  const { columns } = BOARDS[size];
  return renderPawns(positions, undefined, size).map((pawn, index) => {
    const center = cellCenter(positions[index], columns);
    return {
      x: (((pawn.left + pawn.size / 2) / 100) - center.x) * columns,
      y: (((pawn.top + pawn.size / 2) / 100) - center.y) * columns,
    };
  });
}

function expectOffsets(positions: number[], expected: [number, number][]) {
  const offsets = offsetsInCells(positions);
  expected.forEach(([x, y], index) => {
    expect(offsets[index].x).toBeCloseTo(x);
    expect(offsets[index].y).toBeCloseTo(y);
  });
}

function isCorner(cell: number, columns: number) {
  const { row, column } = cellPosition(cell, columns);
  return [row, column].every((line) => line === 0 || line === columns - 1);
}

describe('SnakesBoard', () => {
  it.each(GAME_SIZES)('gives every ladder of the %s board at least three rungs', (size) => {
    const { container } = render(<SnakesBoard size={size} />);

    const strokeCounts = [...container.querySelectorAll('.ladder')].map(
      (ladder) => ladder.getAttribute('d')!.split('M').length - 1,
    );

    expect(strokeCounts.length).toBeGreaterThan(0);
    expect(Math.min(...strokeCounts)).toBeGreaterThanOrEqual(RAILS_PER_LADDER + 3);
  });

  it.each(GAME_SIZES)('draws every snake head of the %s board after every snake body', (size) => {
    const { container } = render(<SnakesBoard size={size} />);
    const snakeCount = Object.entries(BOARDS[size].jumps).filter(([from, to]) => to < Number(from)).length;

    const isHead = [...container.querySelectorAll('.snake')].map((part) => part.classList.contains('snake-head'));

    expect(snakeCount).toBeGreaterThan(0);
    expect(isHead).toEqual([...Array<boolean>(snakeCount).fill(false), ...Array<boolean>(snakeCount).fill(true)]);
  });

  it('stands two pawns side by side on the floor of the cell', () => {
    for (const { size } of renderPawns([1, 1])) expect(size).toBeCloseTo(0.6 * CELL_PERCENT);
    expectOffsets(
      [1, 1],
      [
        [-0.248, 0.195],
        [0.248, 0.195],
      ],
    );
  });

  it('stands four pawns in two rows', () => {
    expectOffsets(
      [1, 1, 1, 1],
      [
        [-0.248, -0.4],
        [0.248, -0.4],
        [-0.248, 0.195],
        [0.248, 0.195],
      ],
    );
  });

  it.each([1, 2, 3, 4])('keeps the base of each of %i pawns inside their cell', (count) => {
    for (const { x, y } of offsetsInCells(Array<number>(count).fill(1))) {
      const side = count === 1 ? 1 : 0.6;
      expect(Math.abs(x) + side * WIDEST_BASE_HALF).toBeLessThanOrEqual(0.5);
      expect(y + side / 2).toBeLessThanOrEqual(0.5);
    }
  });

  it('arranges a group by how many pawns it has, not by their seats', () => {
    expectOffsets(
      [9, 10, 8, 8],
      [
        [0, 0],
        [0, 0],
        [-0.248, 0.195],
        [0.248, 0.195],
      ],
    );
    expectOffsets(
      [9, 8, 8, 8],
      [
        [0, 0],
        [-0.248, -0.4],
        [0.248, -0.4],
        [-0.248, 0.195],
      ],
    );
  });

  it.each(GAME_SIZES)('keeps every pawn centre inside its own cell in the corners of the %s board', (size) => {
    const { columns } = BOARDS[size];
    const cornerCells = Array.from({ length: SNAKES_CELL_COUNTS[size] }, (_, index) => index + 1).filter((cell) =>
      isCorner(cell, columns),
    );

    const distances = cornerCells.flatMap((cell) =>
      [1, 2, 3, 4].flatMap((count) =>
        offsetsInCells(Array<number>(count).fill(cell), size).flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]),
      ),
    );

    expect(cornerCells).toHaveLength(4);
    expect(Math.max(...distances)).toBeLessThanOrEqual(0.4 + 1e-9);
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
    expect(parseFloat(mover.style.width)).toBeCloseTo(0.6 * CELL_PERCENT);
    expect(mover.dataset.arrived).toBe('true');
  });

  it('draws the moving pawn alone and does not count it in the group', () => {
    const [mover, first, second] = renderPawns([8, 8, 8], { seat: 0, durationMs: 250 });
    const [alone] = renderPawns([8, 9], { seat: 1, durationMs: 250 });

    expect(mover.size).toBeCloseTo(CELL_PERCENT);
    expect(first.size).toBeCloseTo(0.6 * CELL_PERCENT);
    expect(second.size).toBeCloseTo(0.6 * CELL_PERCENT);
    expect(alone.size).toBeCloseTo(CELL_PERCENT);
  });

  it('numbers the cells only when asked', () => {
    const numbers = (numbered: boolean) =>
      [...render(<SnakesBoard size="small" numbered={numbered} />).container.querySelectorAll('.cell-number')].map(
        (cell) => cell.textContent,
      );

    expect(numbers(false)).toEqual([]);
    expect(numbers(true)).toHaveLength(36);
  });
});
