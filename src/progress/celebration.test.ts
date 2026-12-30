import { describe, expect, it } from 'vitest';
import { rewardKey } from '../content/rewards';
import type { Profile } from '../data/model';
import { makeProfiles } from '../test/render-app';
import { markCelebrated, pendingCelebration } from './celebration';

const [anna] = makeProfiles('Anna');
const listed = (profile: Profile) =>
  pendingCelebration(profile).map(({ level, rewards }) => [level, rewards.map(rewardKey)]);
const celebrateAll = (profile: Profile) =>
  pendingCelebration(profile).reduce((current, { level }) => markCelebrated(current, level), profile);

describe('pendingCelebration', () => {
  it('has nothing for a new profile', () => {
    expect(pendingCelebration(anna)).toEqual([]);
  });

  it('lists every level passed together', () => {
    expect(listed({ ...anna, stars: 12 })).toEqual([
      [2, ['item:cat', 'sheet:coloring-1', 'pawn:wood-car']],
      [3, ['item:yarn', 'size:memory:medium', 'frame:rope']],
      [4, ['item:cow', 'sheet:recipe-1', 'background:meadow', 'pawn:wood-hen']],
    ]);
  });

  it('records the prizes of one level and keeps the others pending', () => {
    const marked = markCelebrated({ ...anna, stars: 6 }, 2);

    expect(marked).toMatchObject({
      celebratedLevel: 2,
      celebratedRewards: ['item:cat', 'sheet:coloring-1', 'pawn:wood-car'],
    });
    expect(listed(marked).map(([level]) => level)).toEqual([3]);
  });

  it('keeps the profile for a level with no party', () => {
    expect(markCelebrated(anna, 5)).toBe(anna);
  });

  it('finds a prize added to an old level', () => {
    const seen = celebrateAll({ ...anna, stars: 12 });
    expect(pendingCelebration(seen)).toEqual([]);

    const missing = { ...seen, celebratedRewards: seen.celebratedRewards.filter((key) => key !== 'pawn:wood-car') };

    expect(listed(missing)).toEqual([[2, ['pawn:wood-car']]]);
  });

  it('gives one party to every overdue sheet', () => {
    const seen = celebrateAll({ ...anna, secondStyle: 'tin', stars: 90 });
    const beforeSheets = {
      ...seen,
      celebratedRewards: seen.celebratedRewards.filter((key) => !key.startsWith('sheet:')),
    };

    expect(beforeSheets.celebratedLevel).toBe(12);
    expect(listed(beforeSheets)).toEqual([
      [2, ['sheet:coloring-1']],
      [4, ['sheet:recipe-1']],
      [5, ['sheet:craft-1']],
      [6, ['sheet:together-1']],
      [7, ['sheet:coloring-2']],
      [9, ['sheet:recipe-2']],
      [10, ['sheet:craft-2']],
      [12, ['sheet:together-2']],
    ]);
    expect(pendingCelebration(celebrateAll(beforeSheets))).toEqual([]);
  });

  it('holds the third box until the second is chosen', () => {
    const level11 = { ...anna, stars: 80 };
    expect(listed(level11).at(-1)).toEqual([11, ['item:castle', 'avatar:rabbit']]);
    const seen = celebrateAll(level11);
    expect(pendingCelebration(seen)).toEqual([]);

    expect(listed({ ...seen, secondStyle: 'tin' })).toEqual([[11, ['boxStyle:third']]]);
  });

  it('celebrates the first silver pawn at level 13', () => {
    const seen = celebrateAll({ ...anna, secondStyle: 'tin', stars: 90 });

    expect(listed({ ...seen, stars: 100 })).toEqual([[13, ['pawn:silver-cat']]]);
  });

  it('celebrates level 21 without prizes', () => {
    const seen = celebrateAll({ ...anna, secondStyle: 'tin', stars: 170 });

    expect(listed({ ...seen, stars: 180 })).toEqual([[21, []]]);
    expect(celebrateAll({ ...seen, stars: 180 }).celebratedLevel).toBe(21);
  });

  it('stays short for a very large number of stars', () => {
    const parties = pendingCelebration({ ...anna, stars: Number.MAX_SAFE_INTEGER });

    expect(parties).toHaveLength(29);
    expect(parties.at(-1)).toEqual({ level: 900719925474102, rewards: [] });
  });
});
