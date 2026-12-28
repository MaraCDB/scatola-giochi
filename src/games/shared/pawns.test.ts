import { describe, expect, it } from 'vitest';
import { PAWN_FIGURES } from '../../data/model';
import { findFreePawn } from './pawns';

describe('findFreePawn', () => {
  it('gives the first wooden pawn that nobody has, a silver one taking nothing', () => {
    expect(findFreePawn([{ pawn: 'wood-cat' }, { pawn: 'wood-car' }, { pawn: 'silver-cow' }])).toBe('wood-cow');
  });

  it('gives the first of all when every silver pawn is taken', () => {
    const taken = PAWN_FIGURES.map((figure) => ({ pawn: `wood-${figure}` as const }));

    expect(findFreePawn(taken)).toBe('wood-cat');
  });
});
