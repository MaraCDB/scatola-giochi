import { PAWN_FIGURES, type PawnId, type Seat } from '../../data/model';

const SILVER_PAWNS = PAWN_FIGURES.map((figure) => `silver-${figure}` as const);

/**
 * First silver pawn that nobody at these seats has, or the first of all when every one is taken.
 */
export function findFreePawn(taken: readonly Pick<Seat, 'pawn'>[]): PawnId {
  return SILVER_PAWNS.find((pawn) => taken.every((seat) => seat.pawn !== pawn)) ?? SILVER_PAWNS[0];
}
