import { act, fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../content/text.it';
import { makeProfiles, renderApp, saveData } from '../test/render-app';

describe('ProfilePicker', () => {
  afterEach(() => {
    localStorage.clear();
    Reflect.deleteProperty(document.documentElement, 'requestFullscreen');
  });

  it('opens the picker when a profile exists', () => {
    saveData({ profiles: makeProfiles('Anna') });

    renderApp();

    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Anna' })).toBeDefined();
    expect(screen.getByRole('button', { name: TEXT.addProfile })).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('hides the plus button with six profiles', () => {
    saveData({ profiles: makeProfiles('A', 'B', 'C', 'D', 'E', 'F') });

    renderApp();

    expect(screen.getAllByRole('button')).toHaveLength(6);
    expect(screen.queryByRole('button', { name: TEXT.addProfile })).toBeNull();
  });

  it('opens the box of the touched profile in fullscreen', async () => {
    const requestFullscreen = vi.fn(() => Promise.resolve());
    Object.assign(document.documentElement, { requestFullscreen });
    saveData({ profiles: makeProfiles('Anna', 'Bruno') });
    renderApp();

    await fireEvent.click(screen.getByRole('button', { name: 'Bruno' }));

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Bruno' })).toBeDefined();
  });

  it('returns to the picker when the profile no longer exists', async () => {
    const profiles = makeProfiles('Anna', 'Bruno');
    saveData({ profiles });
    const { store } = renderApp();
    await fireEvent.click(screen.getByRole('button', { name: 'Bruno' }));

    await act(() => store.update((data) => ({ ...data, profiles: [profiles[0]] })));

    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Anna' })).toBeDefined();
  });

  it('warns the adult on the picker too', () => {
    saveData({ profiles: makeProfiles('Anna') });
    const storage = {
      getItem: (key: string) => localStorage.getItem(key),
      setItem: () => {
        throw new Error('full');
      },
    } as unknown as Storage;
    const { store } = renderApp(storage);

    void act(() => store.update((data) => ({ ...data, settings: { ...data.settings, muted: true } })));

    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
  });
});
