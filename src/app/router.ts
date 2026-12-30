import { GAME_IDS, SHEET_IDS, type GameId, type SheetId } from '../data/model';

export type Screen =
  | { name: 'picker' | 'new-profile' | 'box' | 'backpack' | 'drawer' | 'parents' }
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

const PLAIN_NAMES = ['picker', 'new-profile', 'box', 'backpack', 'drawer', 'parents'] as const;
const PICKER: Route = { screen: { name: 'picker' }, profileId: null };
const SHEET_ADDRESS = '#foglio=';

/**
 * The part of the address that opens a sheet directly, without choosing a child.
 */
export function sheetAddress(id: SheetId): string {
  return `${SHEET_ADDRESS}${id}`;
}

function parseAddress({ hash }: Location): Route {
  const id = SHEET_IDS.find((candidate) => hash === sheetAddress(candidate));
  return id ? { screen: { name: 'sheet', id }, profileId: null } : PICKER;
}

function plainAddress({ href }: Location): string {
  return href.split('#')[0];
}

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
 * Creating it turns the current history entry into the picker, so a reload always starts there, or into the sheet named
 * by a direct address. The same goes for an address typed while the app is open.
 */
export function createRouter(history: History, target: Window): Router {
  const listeners = new Set<() => void>();
  const current = () => (history.state ? parseRoute(history.state) : parseAddress(target.location));

  function openAddress() {
    const route = parseAddress(target.location);
    history.replaceState(route, '', route === PICKER ? plainAddress(target.location) : undefined);
  }

  openAddress();

  return {
    current,
    go(screen, options = {}) {
      const { profileId = current().profileId, replace } = options;
      const route = createRoute(screen, profileId);
      const address = plainAddress(target.location);
      if (replace) history.replaceState(route, '', address);
      else history.pushState(route, '', address);
      [...listeners].forEach((listener) => listener());
    },
    back: () => history.back(),
    subscribe(listener) {
      const onAddressChange = () => {
        if (!history.state) openAddress();
        listener();
      };
      listeners.add(listener);
      target.addEventListener('popstate', onAddressChange);
      target.addEventListener('hashchange', onAddressChange);
      return () => {
        listeners.delete(listener);
        target.removeEventListener('popstate', onAddressChange);
        target.removeEventListener('hashchange', onAddressChange);
      };
    },
  };
}
