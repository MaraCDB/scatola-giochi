import { act, fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PREVIEW_TEXT, TEXT } from '../content/text.it';
import type { AppData } from '../data/model';
import { DATA_KEY } from '../data/storage';
import { makeFullStorage, makeProfiles, renderApp, saveData } from '../test/render-app';

const mute = (data: AppData): AppData => ({ ...data, settings: { ...data.settings, muted: true } });

async function openBoxOfAnna(storage?: Storage) {
  const now = vi.spyOn(performance, 'now').mockReturnValue(0);
  saveData({ profiles: makeProfiles('Anna') });
  const view = renderApp(storage);
  now.mockReturnValue(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Anna' }));
  return view;
}

describe('App', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  it('renders the app title', () => {
    renderApp();

    expect(TEXT.appName).toBe('La scatola dei giochi');
    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
  });

  it('shows the failed save in the box', async () => {
    const { store, container } = await openBoxOfAnna(makeFullStorage());
    const box = container.querySelector('main');
    const title = screen.getByRole('heading', { name: 'Anna' });
    expect(screen.queryByRole('alert')).toBeNull();

    await act(() => store.update(mute));

    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
    expect(container.querySelector('main')).toBe(box);
    expect(document.activeElement).toBe(title);
  });

  it('keeps the unreadable warning out of the box', async () => {
    const { store } = await openBoxOfAnna();
    localStorage.setItem(DATA_KEY, '{"version":2}');

    await act(() => store.update((data) => data));

    expect(store.problem()).toBe('unreadable');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the style preview in development', async () => {
    window.history.replaceState(null, '', '/?preview=styles');

    renderApp();

    expect(await screen.findByRole('heading', { name: PREVIEW_TEXT.title }, { timeout: 5000 })).toBeDefined();
  });
});
