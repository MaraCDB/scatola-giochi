import { describe, expect, it } from 'vitest';
import { BOX_STYLES, GAME_SIZES, SHEET_IDS, type Profile } from '../data/model';
import { makeProfiles } from '../test/render-app';
import { boxStyleLevel, chooseBoxStyle, prizeLevel, sizeLevel, unlocked } from './unlocks';

const [anna] = makeProfiles('Anna');
const LEVEL_TOTALS = [0, 2, 6, 12, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170];
const WOODEN_PAWNS_BY_LEVEL_12 = ['cat', 'cow', 'car', 'hen', 'rocket', 'rabbit', 'castle', 'dragon'].map(
  (figure) => `wood-${figure}`,
);
const atLevel = (level: number) => ({ ...anna, stars: LEVEL_TOTALS[level - 1] });

describe('unlocked', () => {
  it('starts with the first prizes only', () => {
    expect(unlocked(anna)).toEqual({
      items: ['die'],
      avatars: ['cat', 'cow'],
      pawns: ['wood-cat', 'wood-cow'],
      frames: ['plain'],
      backgrounds: ['plain'],
      boxStyles: ['cardboard'],
      sheets: [],
      sizes: { snakes: ['small'], goose: ['small'], memory: ['small'] },
    });
  });

  it('opens the prizes of each level', () => {
    expect(unlocked({ ...atLevel(2), stars: 5 }).items).toEqual(['die', 'cat']);
    expect(unlocked(atLevel(3)).sizes).toEqual({ snakes: ['small'], goose: ['small'], memory: ['small', 'medium'] });
    expect(unlocked(atLevel(4)).backgrounds).toEqual(['plain', 'meadow']);
    expect(unlocked(atLevel(5)).sizes.snakes).toEqual(['small', 'medium']);
    expect(unlocked(atLevel(5)).sizes.goose).toEqual(['small', 'medium']);
    expect(unlocked(atLevel(10)).sizes.goose).toEqual(['small', 'medium', 'large']);
    expect(unlocked(atLevel(8)).frames).toEqual(['plain', 'rope', 'dots']);
    expect(unlocked({ ...atLevel(12), secondStyle: 'tin' })).toEqual({
      items: ['die', 'cat', 'yarn', 'cow', 'dragon', 'crown', 'rocket', 'fish', 'car', 'hen', 'castle', 'rainbow'],
      avatars: ['cat', 'cow', 'dragon', 'rabbit'],
      pawns: WOODEN_PAWNS_BY_LEVEL_12,
      frames: ['plain', 'rope', 'dots'],
      backgrounds: ['plain', 'meadow', 'night'],
      boxStyles: ['cardboard', 'tin', 'print'],
      sheets: ['coloring-1', 'recipe-1', 'craft-1', 'together-1', 'coloring-2', 'recipe-2', 'craft-2', 'together-2'],
      sizes: { snakes: ['small', 'medium', 'large'], goose: ['small', 'medium', 'large'], memory: ['small', 'medium', 'large'] },
    });
  });

  it('gives a wooden pawn on even levels up to 12', () => {
    const owned = Array.from({ length: 12 }, (_, index) => unlocked(atLevel(index + 1)).pawns.length);

    expect(owned).toEqual([2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8]);
    expect(unlocked(atLevel(12)).pawns).toEqual(WOODEN_PAWNS_BY_LEVEL_12);
  });

  it('gives a silver pawn from 13 to 20', () => {
    const silver = (level: number) => unlocked(atLevel(level)).pawns.filter((pawn) => pawn.startsWith('silver-'));
    const allSilver = WOODEN_PAWNS_BY_LEVEL_12.map((pawn) => pawn.replace('wood', 'silver'));

    expect(silver(12)).toEqual([]);
    expect(unlocked(atLevel(13)).pawns).toEqual([...WOODEN_PAWNS_BY_LEVEL_12, 'silver-cat']);
    for (let level = 13; level <= 20; level++) expect(silver(level)).toEqual(allSilver.slice(0, level - 12));
  });

  it('holds the third box until the second is chosen', () => {
    expect(unlocked(atLevel(11)).boxStyles).toEqual(['cardboard']);
    expect(unlocked({ ...atLevel(10), secondStyle: 'print' }).boxStyles).toEqual(['cardboard', 'print']);
    expect(unlocked({ ...atLevel(11), secondStyle: 'print' }).boxStyles).toEqual(['cardboard', 'print', 'tin']);
  });
});

describe('sizeLevel', () => {
  it.each([
    { game: 'goose' as const, levels: [undefined, 5, 10] },
    { game: 'memory' as const, levels: [undefined, 3, 8] },
  ])('tells the level that opens each size of $game', ({ game, levels }) => {
    expect(GAME_SIZES.map((size) => sizeLevel(game, size))).toEqual(levels);
  });
});

describe('prizeLevel', () => {
  it('tells the level that wins a prize', () => {
    expect(prizeLevel('item', 'die')).toBeUndefined();
    expect(prizeLevel('avatar', 'rabbit')).toBe(11);
    expect(prizeLevel('pawn', 'silver-dragon')).toBe(20);
    expect(prizeLevel('frame', 'rope')).toBe(3);
  });

  it('tells the level that wins each sheet', () => {
    expect(Object.fromEntries(SHEET_IDS.map((id) => [id, prizeLevel('sheet', id)]))).toEqual({
      'coloring-1': 2,
      'coloring-2': 7,
      'recipe-1': 4,
      'recipe-2': 9,
      'craft-1': 5,
      'craft-2': 10,
      'together-1': 6,
      'together-2': 12,
    });
  });
});

describe('box styles', () => {
  const tinAt = (level: number): Profile => ({ ...atLevel(level), startStyle: 'tin', boxStyle: 'tin' });
  const levelsOf = (profile: Profile) => BOX_STYLES.map((style) => boxStyleLevel(profile, style));

  it('closes the other two boxes before level 6', () => {
    expect(levelsOf(tinAt(5))).toEqual([undefined, 6, 6]);
  });

  it('lets every box be touched until the second is chosen', () => {
    expect(levelsOf(tinAt(7))).toEqual([undefined, undefined, undefined]);
  });

  it('keeps the first other box touched as the second one', () => {
    const chosen = chooseBoxStyle(tinAt(7), 'print');

    expect(chosen).toMatchObject({ secondStyle: 'print', boxStyle: 'print' });
    expect(levelsOf(chosen)).toEqual([undefined, 11, undefined]);
  });

  it('opens the third box at level 11', () => {
    expect(levelsOf({ ...tinAt(10), secondStyle: 'print' })).toEqual([undefined, 11, undefined]);
    expect(levelsOf({ ...tinAt(11), secondStyle: 'print' })).toEqual([undefined, undefined, undefined]);
  });

  it('does not take the starting box as the second one', () => {
    expect(chooseBoxStyle(tinAt(7), 'tin')).toMatchObject({ secondStyle: null, boxStyle: 'tin' });
  });

  it('leaves the profile as it is for a closed box', () => {
    const profile = tinAt(5);

    expect(chooseBoxStyle(profile, 'print')).toBe(profile);
  });
});
