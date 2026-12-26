import type { AppData, GameId, MemoryState, SnakesState } from '../../data/model';
import { updateProfile } from '../../data/profiles';

/**
 * Returns the data with the saved game of one owner replaced, or removed with `null`.
 * An unknown owner gives back the same data.
 */
export function saveGame(data: AppData, ownerId: string, game: 'snakes', state: SnakesState | null): AppData;
export function saveGame(data: AppData, ownerId: string, game: 'memory', state: MemoryState | null): AppData;
export function saveGame(
  data: AppData,
  ownerId: string,
  game: GameId,
  state: SnakesState | MemoryState | null,
): AppData {
  return updateProfile(data, ownerId, (profile) => ({
    ...profile,
    savedGames: { ...profile.savedGames, [game]: state },
  }));
}
