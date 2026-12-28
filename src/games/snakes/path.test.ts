import { describe, expect, it } from 'vitest';
import { BOARD_DRAWING, FARM_BOARDS } from '../../content/farm-boards';
import { GAME_SIZES } from '../../data/model';
import type { Point } from '../shared/PathBoard';
import { cellCenter, jumpPoint } from './path';

const inPixels = ({ x, y }: Point) => [x * BOARD_DRAWING.width, y * BOARD_DRAWING.height];

const distance = ([fromX, fromY]: readonly number[], [toX, toY]: readonly number[]) =>
  Math.hypot(toX - fromX, toY - fromY);

function expectSamePoint(actual: Point, expected: Point) {
  expect(actual.x).toBeCloseTo(expected.x, 9);
  expect(actual.y).toBeCloseTo(expected.y, 9);
}

describe('cellCenter', () => {
  it('returns the standing point in fractions of the drawing', () => {
    expect(cellCenter('small', 3)).toEqual({ x: 460 / 950, y: 922 / 1056 });
  });
});

describe('jumpPoint', () => {
  it('is halfway along a straight jump at t = 0.5', () => {
    expectSamePoint(jumpPoint('small', 11, 0.5), { x: 550 / 950, y: 644 / 1056 });
  });

  it.each(GAME_SIZES)('starts and ends every jump of the %s board on the centres of its cells', (size) => {
    for (const [from, to] of Object.entries(FARM_BOARDS[size].jumps)) {
      expectSamePoint(jumpPoint(size, Number(from), 0), cellCenter(size, Number(from)));
      expectSamePoint(jumpPoint(size, Number(from), 1), cellCenter(size, to));
    }
  });

  it('follows the bends of a slide at a constant speed', () => {
    const { cells, jumps, bends } = FARM_BOARDS.small;
    const line = [cells[33 - 1], ...bends[33], cells[jumps[33] - 1]];
    const length = line.slice(1).reduce((total, point, index) => total + distance(line[index], point), 0);
    const points = Array.from({ length: 201 }, (_, step) => inPixels(jumpPoint('small', 33, step / 200)));

    for (const bend of bends[33]) expect(Math.min(...points.map((point) => distance(point, bend)))).toBeLessThan(3);
    const steps = points.slice(1).map((point, index) => distance(points[index], point));
    expect(Math.max(...steps)).toBeLessThanOrEqual(length / 200 + 1e-6);
  });
});
