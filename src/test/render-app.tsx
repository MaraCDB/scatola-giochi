import { fireEvent, render, screen } from '@testing-library/preact';
import type { ComponentChildren } from 'preact';
import { vi } from 'vitest';
import { App } from '../app/App';
import { SoundContext } from '../audio/sound-context';
import type { SoundPlayer } from '../audio/sound-player';
import { emptyAppData, type AppData } from '../data/model';
import { createProfile } from '../data/profiles';
import { DATA_KEY } from '../data/storage';
import { createStore } from '../data/store';
import { StoreContext } from '../data/store-context';

export function makeProfiles(...names: string[]) {
  return names.map((name) => createProfile({ name, avatar: 'cat', startStyle: 'cardboard' }, new Date('2026-12-26')));
}

export function saveData(changes: Partial<AppData>) {
  localStorage.setItem(DATA_KEY, JSON.stringify({ ...emptyAppData(), ...changes }));
}

/**
 * Takes over the clock and returns a tap on a button by name, made after its screen has settled.
 */
export function createTapper() {
  let time = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => time);
  return async (name: string) => {
    time += 1000;
    await fireEvent.click(screen.getByRole('button', { name }));
  };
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
