import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import type { Seat } from '../../data/model';
import { renderWithStore } from '../../test/render-app';
import { PathBoard, placeOnCell, type PathBoardShape, type PawnMotion } from './PathBoard';

const seats: Seat[] = Array.from({ length: 4 }, () => ({ kind: 'guest', avatar: 'cat', pawn: 'silver-cat' }));

const shape: PathBoardShape = {
  widthToHeight: 0.5,
  cellWidth: 0.2,
  pawnSize: 0.1,
  footDrop: 0.04,
  cellCenter: (cell) => ({ x: cell / 10, y: 0.5 }),
};

function renderBoard(positions: number[], motion?: PawnMotion) {
  const { container } = renderWithStore(
    <PathBoard shape={shape} seats={seats} positions={positions} motion={motion}>
      <img class="artwork" alt="" />
    </PathBoard>,
  );
  return container;
}

const count = (container: Element, selector: string) => container.querySelectorAll(selector).length;

function expectSquare(
  square: ReturnType<typeof placeOnCell>,
  expected: { left: number; top: number; size: number },
) {
  expect(square.left).toBeCloseTo(expected.left);
  expect(square.top).toBeCloseTo(expected.top);
  expect(square.size).toBeCloseTo(expected.size);
}

describe('placeOnCell', () => {
  it('stands a lone pawn with its foot below the centre of the cell by the foot drop', () => {
    expectSquare(placeOnCell(shape, 5, 0, 1), { left: 0.45, top: 0.52 - 0.82 * 0.05, size: 0.1 });
  });

  it.each([
    [2, [[-0.2, -0.12], [0.2, 0.12]]],
    [3, [[-0.21, -0.17], [0.21, -0.17], [0, 0.19]]],
    [4, [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]],
  ])('centres %i discs on their places around the cell, without the foot drop', (groupSize, offsets) => {
    offsets.forEach(([x, y], place) => {
      expectSquare(placeOnCell(shape, 5, place, groupSize), {
        left: 0.5 + x * 0.2 - 0.054,
        top: 0.5 + y * 0.1 - 0.027,
        size: 0.108,
      });
    });
  });
});

describe('PathBoard', () => {
  it('shows the drawing alone without players, and needs no store for it', () => {
    const { container } = render(
      <PathBoard shape={shape}>
        <img class="artwork" alt="" />
      </PathBoard>,
    );

    expect(count(container, '.path-board > .artwork')).toBe(1);
    expect(count(container, '.board-pawn')).toBe(0);
    expect(container.querySelector<HTMLElement>('.path-board')!.style.getPropertyValue('--board-ratio')).toBe('0.5');
  });

  it('shows a lone player as a whole pawn', () => {
    const board = renderBoard([3]);

    expect(count(board, '.seat-pawn')).toBe(1);
    expect(count(board, '.seat-disc')).toBe(0);
  });

  it.each([2, 3, 4])('shows %i players standing on one cell as discs', (players) => {
    const board = renderBoard(Array(players).fill(3));

    expect(count(board, '.seat-disc')).toBe(players);
    expect(count(board, '.seat-pawn')).toBe(0);
  });

  it('keeps the moving pawn and the one it leaves whole', () => {
    const board = renderBoard([3, 3], { seat: 0, durationMs: 250 });

    expect(count(board, '.seat-pawn')).toBe(2);
    expect(count(board, '.seat-disc')).toBe(0);
  });

  it('lets the style sheet move a jumping pawn on a path without jump points', () => {
    const board = renderBoard([3], { seat: 0, durationMs: 700, jumpFrom: 1 });

    expect(board.querySelector<HTMLElement>('.board-pawn')!.dataset.jumping).toBeUndefined();
  });
});
