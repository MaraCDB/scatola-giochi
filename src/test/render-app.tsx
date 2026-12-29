import { fireEvent, render, screen } from '@testing-library/preact';
import type { ComponentChildren } from 'preact';
import { vi } from 'vitest';
import { App } from '../app/App';
import { SoundContext } from '../audio/sound-context';
import type { SoundPlayer } from '../audio/sound-player';
import { TEXT } from '../content/text.it';
import { emptyAppData, type AppData, type Profile } from '../data/model';
import { createProfile } from '../data/profiles';
import { DATA_KEY } from '../data/storage';
import { createStore } from '../data/store';
import { StoreContext } from '../data/store-context';
import { markCelebrated, pendingCelebration } from '../progress/celebration';

export function makeProfiles(...names: string[]) {
  return names.map((name) => createProfile({ name, avatar: 'cat', startStyle: 'cardboard' }, new Date('2026-12-26')));
}

/**
 * The profile with every party it is waiting for already seen.
 */
export function celebrated(profile: Profile): Profile {
  return pendingCelebration(profile).reduce((current, party) => markCelebrated(current, party.level), profile);
}

export function saveData(changes: Partial<AppData>) {
  localStorage.setItem(DATA_KEY, JSON.stringify({ ...emptyAppData(), ...changes }));
}

/**
 * Takes over the clock and returns a tap on a button, by name or element, made after its screen has settled.
 */
export function createTapper() {
  let time = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => time);
  return async (target: string | Element) => {
    time += 1000;
    await fireEvent.click(typeof target === 'string' ? screen.getByRole('button', { name: target }) : target);
  };
}

/**
 * Seats a sibling, a guest or the robot from the setup screen, through the first free seat.
 */
export async function seatPlayer(tap: ReturnType<typeof createTapper>, name: string) {
  await tap(screen.getAllByRole('button', { name: TEXT.addPlayer })[0]);
  await tap(name);
}

export function makeFullStorage() {
  return {
    getItem: (key: string) => localStorage.getItem(key),
    setItem: () => {
      throw new Error('full');
    },
  } as unknown as Storage;
}

export function renderWithStore(children: ComponentChildren, storage: Storage | null = localStorage) {
  const store = createStore(storage);
  const view = render(<StoreContext.Provider value={store}>{children}</StoreContext.Provider>);
  return { ...view, store };
}

export function renderApp(storage: Storage | null = localStorage, sound?: SoundPlayer) {
  const app = <App />;
  return renderWithStore(sound ? <SoundContext.Provider value={sound}>{app}</SoundContext.Provider> : app, storage);
}
