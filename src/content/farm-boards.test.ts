import { describe, expect, it } from 'vitest';
import { BOARD_IDS, GAME_SIZES, type GameSize } from '../data/model';
import { BOARD_DRAWING, FARM_BOARDS, type DrawingPoint } from './farm-boards';

const EXPECTED_COUNTS: Record<GameSize, number> = { small: 40, medium: 60, large: 80 };

const EXPECTED_JUMPS: Record<GameSize, Record<number, number>> = {
  small: { 3: 12, 11: 20, 18: 31, 30: 37, 13: 2, 22: 8, 33: 16, 39: 26 },
  medium: { 2: 18, 6: 12, 24: 38, 26: 35, 45: 58, 16: 3, 33: 29, 40: 22, 54: 49, 56: 47 },
  large: { 3: 20, 9: 13, 25: 44, 51: 66, 53: 64, 68: 72, 17: 6, 37: 32, 40: 30, 42: 27, 60: 56, 78: 62 },
};

const MIN_CELL_STEP = 55;
const MAX_CELL_STEP = 110;
const MAX_BEND_DISTANCE = 70;

const distanceBetween = ([fromX, fromY]: DrawingPoint, [toX, toY]: DrawingPoint) => Math.hypot(toX - fromX, toY - fromY);

function distanceFromLine(point: DrawingPoint, start: DrawingPoint, end: DrawingPoint): number {
  const [deltaX, deltaY] = [end[0] - start[0], end[1] - start[1]];
  const along = ((point[0] - start[0]) * deltaX + (point[1] - start[1]) * deltaY) / (deltaX ** 2 + deltaY ** 2);
  const share = Math.min(1, Math.max(0, along));
  return distanceBetween(point, [start[0] + deltaX * share, start[1] + deltaY * share]);
}

describe('FARM_BOARDS', () => {
  it('has one picture for each size', () => {
    expect(GAME_SIZES.map((size) => FARM_BOARDS[size].picture)).toEqual(BOARD_IDS.filter((id) => id.startsWith('farm-')));
  });

  describe.each(GAME_SIZES)('the %s board', (size) => {
    const { cells, jumps, bends } = FARM_BOARDS[size];

    it('has one point inside the drawing for every cell', () => {
      expect(cells).toHaveLength(EXPECTED_COUNTS[size]);
      expect(cells.every(([x, y]) => x > 0 && x < BOARD_DRAWING.width && y > 0 && y < BOARD_DRAWING.height)).toBe(true);
    });

    it('has the ladders and slides of its drawing', () => {
      expect(jumps).toEqual(EXPECTED_JUMPS[size]);
    });

    it('never jumps from or to the first or last cell, nor from one jump into another', () => {
      const jumpCells = Object.entries(jumps).flatMap(([from, to]) => [Number(from), to]);
      expect(jumpCells.every((cell) => cell > 1 && cell < EXPECTED_COUNTS[size])).toBe(true);
      expect(Object.values(jumps).filter((to) => to in jumps)).toEqual([]);
    });

    it('bends only the lines of its jumps', () => {
      expect(Object.keys(bends).filter((from) => !(from in jumps))).toEqual([]);
    });

    it('keeps neighbouring cells about one tile apart', () => {
      const steps = cells.slice(1).map((cell, index) => distanceBetween(cells[index], cell));

      expect(steps.filter((step) => step < MIN_CELL_STEP || step > MAX_CELL_STEP)).toEqual([]);
    });

    it('bends every jump close to the straight line between its cells', () => {
      const strays = Object.entries(bends).flatMap(([from, points]) =>
        points.filter(
          (point) =>
            distanceFromLine(point, cells[Number(from) - 1], cells[jumps[Number(from)] - 1]) > MAX_BEND_DISTANCE,
        ),
      );

      expect(strays).toEqual([]);
    });
  });
});
