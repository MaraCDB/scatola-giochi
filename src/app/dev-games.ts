import type { GameId } from '../data/model';

const MAX_TRIAL_GAMES = 12;

/**
 * Development helper: with `?games=NN` in the address, a whole number from 1 to 12, returns the games repeated up to
 * that many, to try the box with more of them. Otherwise returns the list received.
 */
export function withTrialGames(games: readonly GameId[], search: string): readonly GameId[] {
  const text = new URLSearchParams(search).get('games') ?? '';
  const count = /^\d+$/.test(text) ? Number(text) : 0;
  if (count < 1 || count > MAX_TRIAL_GAMES) return games;
  return Array.from({ length: count }, (_, index) => games[index % games.length]);
}
