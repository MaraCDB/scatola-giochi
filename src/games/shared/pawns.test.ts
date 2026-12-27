import { describe, expect, it } from 'vitest';
import { PAWN_FIGURES } from '../../data/model';
import { findFreePawn } from './pawns';

describe('findFreePawn', () => {
  it('gives the first silver pawn that nobody has, a golden one taking nothing', () => {
    expect(findFreePawn([{ pawn: 'silver-cat' }, { pawn: 'silver-car' }, { pawn: 'gold-cow' }])).toBe('silver-cow');
  });

  it('gives the first of all when every silver pawn is taken', () => {
    const taken = PAWN_FIGURES.map((figure) => ({ pawn: `silver-${figure}` as const }));

    expect(findFreePawn(taken)).toBe('silver-cat');
  });
});
