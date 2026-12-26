import { act, fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSoundPlayer } from '../audio/sound-player';
import { renderSound, SOUND_IDS } from '../audio/synth';
import { AVATAR_NAMES, PREVIEW_TEXT, SOUND_PREVIEW_TEXT, STYLE_NAMES, TEXT } from '../content/text.it';
import type { AppData } from '../data/model';
import { DATA_KEY } from '../data/storage';
import { makeFakeAudio } from '../test/fake-audio';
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

const openLength = renderSound('open', 8000).length;

function renderAppWithSound(audio = makeFakeAudio()) {
  const view = renderApp(localStorage, createSoundPlayer(audio.createContext));
  return { ...view, audio };
}

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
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

  it('plays the open sound with the very tap that opens a box', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    const { audio } = renderAppWithSound();
    expect(audio.createContext).not.toHaveBeenCalled();

    await fireEvent.click(screen.getByRole('button', { name: 'Anna' }));

    expect(audio.played.map((buffer) => buffer.length)).toEqual([openLength]);
  });

  it('plays the open sound after creating a child, with the mute button on every step', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    const press = (name: string) => {
      now.mockReturnValue(performance.now() + 1000);
      return fireEvent.click(screen.getByRole('button', { name }));
    };
    const { audio } = renderAppWithSound();
    const muteButton = () => screen.getByRole('button', { name: TEXT.muteSound });

    expect(muteButton()).toBeDefined();
    await fireEvent.input(screen.getByLabelText(TEXT.nameLabel), { target: { value: 'Anna' } });
    await press(TEXT.next);
    expect(muteButton()).toBeDefined();
    await press(AVATAR_NAMES.cat);
    expect(muteButton()).toBeDefined();
    expect(audio.played).toHaveLength(0);
    await press(STYLE_NAMES.tin);

    expect(audio.played.map((buffer) => buffer.length)).toEqual([openLength]);
  });

  it('obeys the saved mute and volume in the picker and in the box', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    saveData({ profiles: makeProfiles('Anna'), settings: { muted: true, volume: 0.4 } });
    const { audio } = renderAppWithSound();
    expect(screen.getByRole('button', { name: TEXT.unmuteSound })).toBeDefined();

    now.mockReturnValue(1000);
    await fireEvent.click(screen.getByRole('button', { name: 'Anna' }));
    expect(audio.played).toHaveLength(0);

    now.mockReturnValue(2000);
    await fireEvent.click(screen.getByRole('button', { name: TEXT.unmuteSound }));
    await vi.waitFor(() => expect(audio.gain.value).toBe(0.4));
  });

  it('obeys a mute chosen in another tab', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    const { audio } = renderAppWithSound();
    await fireEvent.keyDown(document.body, { key: 'Tab' });
    saveData({ profiles: makeProfiles('Anna'), settings: { muted: true, volume: 0.7 } });

    await act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: DATA_KEY, storageArea: localStorage }));
    });

    expect(audio.gain.value).toBe(0);
  });

  it('resumes the audio when the page is visible again, only after a first touch', async () => {
    const { audio, unmount } = renderAppWithSound();

    setVisibility('visible');
    expect(audio.createContext).not.toHaveBeenCalled();

    await fireEvent.touchEnd(document.body);
    setVisibility('hidden');
    expect(audio.resume).toHaveBeenCalledTimes(1);
    setVisibility('visible');
    expect(audio.resume).toHaveBeenCalledTimes(2);

    unmount();
    await fireEvent.click(document.body);
    expect(audio.resume).toHaveBeenCalledTimes(2);
  });

  it('plays every sound from the sound preview in development', async () => {
    window.history.replaceState(null, '', '/?preview=sounds');
    const { audio } = renderAppWithSound();

    for (const name of Object.values(SOUND_PREVIEW_TEXT.sounds)) {
      await fireEvent.click(await screen.findByRole('button', { name }, { timeout: 5000 }));
    }

    expect(audio.played).toHaveLength(SOUND_IDS.length);
  });

  it('shows the style preview in development', async () => {
    window.history.replaceState(null, '', '/?preview=styles');

    renderApp();

    expect(await screen.findByRole('heading', { name: PREVIEW_TEXT.title }, { timeout: 5000 })).toBeDefined();
  });
});
