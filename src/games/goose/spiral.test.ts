import { describe, expect, it } from 'vitest';
import { GAME_SIZES, GOOSE_CELL_COUNTS } from '../../data/model';
import { gooseCells, gooseShape } from './spiral';

describe('gooseCells', () => {
  it.each(GAME_SIZES)('draws every cell of the %s board once, as a closed outline', (size) => {
    const cells = gooseCells(size);

    expect(cells).toHaveLength(GOOSE_CELL_COUNTS[size]);
    cells.forEach(({ outline }) => expect(outline).toMatch(/^M[\d. L-]+Z$/));
    expect(gooseCells(size)).toBe(cells);
  });

  it.each([
    ['small', 1, 380.1, 993.5],
    ['small', 21, 389.7, 348.7],
    ['medium', 42, 331.1, 619.9],
    ['large', 63, 473.0, 761.6],
  ] as const)('centres the %s cell %i where the approved drawing has it', (size, cell, x, y) => {
    const [centerX, centerY] = gooseCells(size)[cell - 1].center;

    expect(Math.abs(centerX - x)).toBeLessThanOrEqual(1);
    expect(Math.abs(centerY - y)).toBeLessThanOrEqual(1);
  });
});

describe('gooseShape', () => {
  it('sizes the pawns on the cells of the drawing', () => {
    const shape = gooseShape('small');
    const width = 132.548 / 882;

    expect(shape.widthToHeight).toBeCloseTo(882 / 1152);
    expect(shape.cellWidth).toBeCloseTo(width);
    expect(shape.pawnSize).toBeCloseTo(1.02 * width);
    expect(shape.footDrop).toBeCloseTo(0.3 * width);
    expect(shape.cellCenter(1).x).toBeCloseTo(380.1 / 882, 2);
    expect(shape.cellCenter(1).y).toBeCloseTo(993.5 / 1152, 2);
  });
});
