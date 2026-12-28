import { PAWN_FIGURES, type PawnId, type Seat } from '../../data/model';

const WOODEN_PAWNS = PAWN_FIGURES.map((figure) => `wood-${figure}` as const);

/**
 * First wooden pawn that nobody at these seats has, or the first of all when every one is taken.
 */
export function findFreePawn(taken: readonly Pick<Seat, 'pawn'>[]): PawnId {
  return WOODEN_PAWNS.find((pawn) => taken.every((seat) => seat.pawn !== pawn)) ?? WOODEN_PAWNS[0];
}
