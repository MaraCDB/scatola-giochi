import { describe, expect, it } from 'vitest';
import { cellPosition } from './geometry';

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
