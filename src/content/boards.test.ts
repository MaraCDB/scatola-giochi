import { describe, expect, it } from 'vitest';
import { GAME_SIZES, SNAKES_CELL_COUNTS } from '../data/model';
import { cellPosition } from '../games/snakes/geometry';
import { BOARDS } from './boards';

function readJumps(size: (typeof GAME_SIZES)[number]) {
  return Object.entries(BOARDS[size].jumps).map(([from, to]) => ({ from: Number(from), to }));
}

describe.each(GAME_SIZES)('the %s board', (size) => {
  it('is a square with as many cells as its size', () => {
    expect(BOARDS[size].columns ** 2).toBe(SNAKES_CELL_COUNTS[size]);
  });

  it('keeps every jump inside the board, away from the first and the last cell', () => {
    const cells = readJumps(size).flatMap(({ from, to }) => [from, to]);

    expect(cells.every((cell) => cell > 1 && cell < SNAKES_CELL_COUNTS[size])).toBe(true);
  });

  it('never chains jumps and never keeps a jump on one row', () => {
    const { columns, jumps } = BOARDS[size];

    expect(readJumps(size).filter(({ to }) => to in jumps)).toEqual([]);
    expect(
      readJumps(size).filter(({ from, to }) => cellPosition(from, columns).row === cellPosition(to, columns).row),
    ).toEqual([]);
  });
});
