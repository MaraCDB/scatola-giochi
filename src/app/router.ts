import { SHEET_IDS, type GameId, type SheetId } from '../data/model';

export type Screen =
  | { name: 'picker' | 'new-profile' | 'box' | 'wardrobe' | 'drawer' | 'parents' }
  | { name: 'setup' | 'play'; game: GameId }
  | { name: 'sheet'; id: SheetId };

export interface Route {
  screen: Screen;
  profileId: string | null;
}

export interface Router {
  current(): Route;
  go(screen: Screen, options?: { profileId?: string; replace?: boolean }): void;
  back(): void;
  subscribe(listener: () => void): () => void;
}

const PLAIN_NAMES = ['picker', 'new-profile', 'box', 'wardrobe', 'drawer', 'parents'] as const;
const GAME_IDS: readonly GameId[] = ['snakes', 'memory'];
const PICKER: Route = { screen: { name: 'picker' }, profileId: null };

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function parseScreen(value: unknown): Screen | null {
  const { name, game, id } = asRecord(value);
  const plainName = PLAIN_NAMES.find((candidate) => candidate === name);
  if (plainName) return { name: plainName };
  const gameId = GAME_IDS.find((candidate) => candidate === game);
  if ((name === 'setup' || name === 'play') && gameId) return { name, game: gameId };
  const sheetId = SHEET_IDS.find((candidate) => candidate === id);
  return name === 'sheet' && sheetId ? { name, id: sheetId } : null;
}

function createRoute(screen: Screen, profileId: string | null): Route {
  const isShared = screen.name === 'picker' || screen.name === 'new-profile';
  return { screen, profileId: isShared ? null : profileId };
}

function parseRoute(state: unknown): Route {
  const { screen, profileId } = asRecord(state);
  const parsed = parseScreen(screen);
  return parsed ? createRoute(parsed, typeof profileId === 'string' ? profileId : null) : PICKER;
}

/**
 * Creates the router of the app, which keeps the screen in the history state so that the browser back button works.
 * Creating it turns the current history entry into the picker, so a reload always starts there.
 */
export function createRouter(history: History, target: Window): Router {
  const listeners = new Set<() => void>();
  history.replaceState(PICKER, '');

  return {
    current: () => parseRoute(history.state),
    go(screen, options = {}) {
      const { profileId = parseRoute(history.state).profileId, replace } = options;
      const route = createRoute(screen, profileId);
      if (replace) history.replaceState(route, '');
      else history.pushState(route, '');
      [...listeners].forEach((listener) => listener());
    },
    back: () => history.back(),
    subscribe(listener) {
      listeners.add(listener);
      target.addEventListener('popstate', listener);
      return () => {
        listeners.delete(listener);
        target.removeEventListener('popstate', listener);
      };
    },
  };
}
