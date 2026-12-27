import { describe, expect, it } from 'vitest';
import { GAME_IDS } from '../data/model';
import { withTrialGames } from './dev-games';

describe('withTrialGames', () => {
  it.each(['', '?games=', '?games=0', '?games=13', '?games=-1', '?games=2.5', '?games=abc'])(
    'returns the list received with "%s"',
    (search) => {
      expect(withTrialGames(GAME_IDS, search)).toBe(GAME_IDS);
    },
  );

  it('repeats the games in turn up to the number asked', () => {
    expect(withTrialGames(GAME_IDS, '?games=7')).toEqual([
      'snakes',
      'memory',
      'snakes',
      'memory',
      'snakes',
      'memory',
      'snakes',
    ]);
  });
});
