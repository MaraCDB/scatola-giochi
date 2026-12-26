import { describe, expect, it } from 'vitest';
import { BOARDS } from '../../content/boards';
import { GAME_SIZES } from '../../data/model';
import { cellCenter, cellPosition, snakePoint } from './geometry';

describe('cellPosition', () => {
  it.each([
    [1, { row: 0, column: 0 }],
    [6, { row: 0, column: 5 }],
    [7, { row: 1, column: 5 }],
    [12, { row: 1, column: 0 }],
    [13, { row: 2, column: 0 }],
    [36, { row: 5, column: 0 }],
  ])('zigzags from the bottom: cell %i', (cell, position) => {
    expect(cellPosition(cell, 6)).toEqual(position);
  });
});

describe('cellCenter', () => {
  it('measures a board of side 1 from the top left corner', () => {
    expect(cellCenter(1, 4)).toEqual({ x: 0.125, y: 0.875 });
    expect(cellCenter(16, 4)).toEqual({ x: 0.125, y: 0.125 });
  });
});

describe.each(GAME_SIZES)('the snakes of the %s board', (size) => {
  const { columns, jumps } = BOARDS[size];
  const snakes = Object.entries(jumps)
    .map(([head, tail]) => ({ head: Number(head), tail }))
    .filter(({ head, tail }) => tail < head);

  it.each(snakes)('curves from cell $head to cell $tail inside the board', ({ head, tail }) => {
    const points = Array.from({ length: 101 }, (_, step) => snakePoint(head, tail, columns, step / 100));

    expect(points[0].x).toBeCloseTo(cellCenter(head, columns).x);
    expect(points[0].y).toBeCloseTo(cellCenter(head, columns).y);
    expect(points[100].x).toBeCloseTo(cellCenter(tail, columns).x);
    expect(points[100].y).toBeCloseTo(cellCenter(tail, columns).y);
    expect(points.every(({ x, y }) => x > 0 && x < 1 && y > 0 && y < 1)).toBe(true);
  });
});
