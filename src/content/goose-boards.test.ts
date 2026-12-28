import { describe, expect, it } from 'vitest';
import { GAME_SIZES, GOOSE_CELL_COUNTS } from '../data/model';
import { GOOSE_BOARDS, type GooseSpecial } from './goose-boards';

const goose: GooseSpecial = { kind: 'goose' };
const bridge: GooseSpecial = { kind: 'bridge', to: 12 };
const barn: GooseSpecial = { kind: 'barn' };
const well: GooseSpecial = { kind: 'well' };

const SPECIALS = {
  small: { 5: goose, 6: bridge, 9: goose, 11: barn, 14: goose, 19: { kind: 'puddle', to: 15 } },
  medium: {
    5: goose, 6: bridge, 9: goose, 14: goose, 18: goose, 19: barn, 23: goose, 27: goose, 31: well, 32: goose, 36: goose,
    39: { kind: 'maze', to: 33 },
  },
  large: {
    5: goose, 6: bridge, 9: goose, 14: goose, 18: goose, 19: barn, 23: goose, 27: goose, 31: well, 32: goose, 36: goose,
    41: goose, 42: { kind: 'maze', to: 39 }, 45: goose, 50: goose, 52: { kind: 'fence' }, 54: goose,
    58: { kind: 'puddle', to: 49 }, 59: goose,
  },
};

describe.each(GAME_SIZES)('the %s goose board', (size) => {
  const { specials } = GOOSE_BOARDS[size];
  const cells = Object.keys(specials).map(Number);

  it('has the special cells of the rules', () => {
    expect(specials).toEqual(SPECIALS[size]);
  });

  it('keeps the first and the last cell free', () => {
    expect(Math.min(...cells)).toBeGreaterThan(1);
    expect(Math.max(...cells)).toBeLessThan(GOOSE_CELL_COUNTS[size]);
  });

  it('moves a pawn only onto a plain cell', () => {
    const destinations = Object.values(specials).flatMap((special) => ('to' in special ? [special.to] : []));

    expect(destinations.length).toBeGreaterThan(0);
    destinations.forEach((destination) => expect(specials[destination]).toBeUndefined());
  });
});
