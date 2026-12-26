import { describe, expect, it } from 'vitest';
import { starProgress } from './levels';

describe('starProgress', () => {
  it.each([
    [0, 1],
    [1, 1],
    [2, 2],
    [6, 3],
    [12, 4],
    [20, 5],
    [30, 6],
    [90, 12],
    [100, 13],
  ])('reaches the levels at the agreed totals', (stars, level) => {
    expect(starProgress(stars).level).toBe(level);
  });

  it.each([
    [0, 0, 2],
    [5, 3, 4],
    [19, 7, 8],
    [20, 0, 10],
    [37, 7, 10],
  ])('counts inside the level of %i stars', (stars, earned, needed) => {
    expect(starProgress(stars)).toMatchObject({ earned, needed });
  });

  it('answers at once for the largest number of stars', () => {
    expect(starProgress(Number.MAX_SAFE_INTEGER)).toEqual({ level: 900719925474102, earned: 1, needed: 10 });
  });
});
