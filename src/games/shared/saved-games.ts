import type { AppData, GameId, GameStates } from '../../data/model';
import { updateProfile } from '../../data/profiles';
import type { AppStore } from '../../data/store';
import { finishGame } from '../../progress/finish-game';

/**
 * Returns the data with the saved game of one owner replaced, or removed with `null`.
 * An unknown owner gives back the same data.
 */
export function saveGame<Game extends GameId>(
  data: AppData,
  ownerId: string,
  game: Game,
  state: GameStates[Game] | null,
): AppData {
  return updateProfile(data, ownerId, (profile) => ({
    ...profile,
    savedGames: { ...profile.savedGames, [game]: state },
  }));
}

export type TurnConflict<Game extends GameId> = { saved: GameStates[Game] | null };

function isSameValue(first: unknown, second: unknown): boolean {
  if (first === second) return true;
  if (typeof first !== 'object' || typeof second !== 'object' || first === null || second === null) return false;
  const keys = Object.keys(first);
  return (
    keys.length === Object.keys(second).length &&
    keys.every((key) => isSameValue((first as Record<string, unknown>)[key], (second as Record<string, unknown>)[key]))
  );
}

function saveGameIf<Game extends GameId>(
  store: AppStore,
  ownerId: string,
  game: Game,
  isExpected: (saved: GameStates[Game] | null) => boolean,
  state: GameStates[Game],
): TurnConflict<Game> | null {
  let conflict: TurnConflict<Game> | null = null;
  store.update((data) => {
    const saved = data.profiles.find((profile) => profile.id === ownerId)?.savedGames[game] ?? null;
    if (isExpected(saved)) return finishGame(saveGame(data, ownerId, game, state), ownerId, game);
    conflict = { saved };
    return data;
  });
  return conflict;
}

/**
 * Writes a turn: `next` replaces the saved game, only while the saved game is still `played`, the state the screen is
 * showing. A finished `next` is removed at once and gives its stars. Returns `null` when written, otherwise nothing
 * changes and the result holds the saved game that wins, or `null` when there is none.
 */
export function saveTurn<Game extends GameId>(
  store: AppStore,
  ownerId: string,
  game: Game,
  played: GameStates[Game],
  next: GameStates[Game],
): TurnConflict<Game> | null {
  return saveGameIf(store, ownerId, game, (saved) => isSameValue(saved, played), next);
}

/**
 * Saves the game `next` started from the end of `finished`, only when there is no other saved game. Returns `null`
 * when written, otherwise nothing changes.
 */
export function saveRematch<Game extends GameId>(
  store: AppStore,
  ownerId: string,
  game: Game,
  finished: GameStates[Game],
  next: GameStates[Game],
): TurnConflict<Game> | null {
  return saveGameIf(store, ownerId, game, (saved) => saved === null || isSameValue(saved, finished), next);
}
