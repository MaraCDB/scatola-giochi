import { GAME_STARS } from '../content/rewards';
import type { AppData, GameId, GameStates } from '../data/model';
import { updateProfile } from '../data/profiles';
import { isMemoryFinished } from '../games/memory/rules';

const IS_FINISHED: { readonly [Game in GameId]: (state: GameStates[Game]) => boolean } = {
  snakes: (state) => state.winner !== null,
  goose: (state) => state.winner !== null,
  memory: isMemoryFinished,
};

/**
 * Returns the data with the finished saved game of one owner removed and its stars given once to every seated profile
 * that still exists. Without a saved game, or with an unfinished one, gives back the same data.
 */
export function finishGame<Game extends GameId>(data: AppData, ownerId: string, game: Game): AppData {
  const saved = data.profiles.find((profile) => profile.id === ownerId)?.savedGames[game];
  if (!saved || !IS_FINISHED[game](saved)) return data;
  const stars = GAME_STARS[game][saved.size];
  const playerIds = new Set(saved.seats.flatMap((seat) => (seat.kind === 'profile' ? [seat.profileId] : [])));
  const cleared = updateProfile(data, ownerId, (profile) => ({
    ...profile,
    savedGames: { ...profile.savedGames, [game]: null },
  }));

  return {
    ...cleared,
    profiles: cleared.profiles.map((profile) =>
      playerIds.has(profile.id)
        ? { ...profile, stars: Math.min(profile.stars + stars, Number.MAX_SAFE_INTEGER) }
        : profile,
    ),
  };
}
