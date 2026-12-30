import { act, fireEvent, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSoundPlayer, type SoundPlayer } from '../audio/sound-player';
import { renderSound, SOUND_IDS } from '../audio/synth';
import { SHEETS } from '../content/sheets';
import { AVATAR_NAMES, PREVIEW_TEXT, SOUND_PREVIEW_TEXT, STYLE_NAMES, TEXT } from '../content/text.it';
import { CURRENT_VERSION, type AppData, type GameId, type GameStates, type Seat } from '../data/model';
import { updateProfile } from '../data/profiles';
import { DATA_KEY } from '../data/storage';
import { makeFakeAudio } from '../test/fake-audio';
import { stubMedia } from '../test/media';
import { createGoose } from '../games/goose/rules';
import { createMemory } from '../games/memory/rules';
import { GAMES } from '../games/registry';
import { createSnakes } from '../games/snakes/rules';
import { celebrated, createTapper, makeFullStorage, makeProfiles, renderApp, saveData } from '../test/render-app';
import { INTO_BACKPACK_MS } from '../screens/party/PartyScreen';
import { PORTRAIT_QUERY } from '../ui/media';
import { LID_MOTION_MS } from './use-lid-motion';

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

  it('says that the game is in development on the lid, in the box and before a game', async () => {
    const ribbon = () => document.querySelector('.development-ribbon');
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    const tap = createTapper();
    expect(ribbon()).not.toBeNull();

    await tap('Anna');
    expect(ribbon()).not.toBeNull();

    await tap(TEXT.snakesName);
    expect(ribbon()!.textContent).toContain(TEXT.developmentNotice);
    expect(ribbon()!.closest('[inert], .stage')).toBeNull();
  });

  it('shows the failed save in the box', async () => {
    let isFull = false;
    const storage = {
      getItem: (key: string) => localStorage.getItem(key),
      setItem: (key: string, value: string) => {
        if (isFull) throw new Error('full');
        localStorage.setItem(key, value);
      },
    } as unknown as Storage;
    const { store, container } = await openBoxOfAnna(storage);
    isFull = true;
    const box = container.querySelector('.box-screen');
    const title = screen.getByRole('heading', { name: TEXT.boxOf('Anna') });
    expect(screen.queryByRole('alert')).toBeNull();

    await act(() => store.update(mute));

    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
    expect(container.querySelector('.box-screen')).toBe(box);
    expect(document.activeElement).toBe(title);
  });

  it('keeps the unreadable warning out of the box', async () => {
    const { store } = await openBoxOfAnna();
    localStorage.setItem(DATA_KEY, `{"version":${CURRENT_VERSION + 1}}`);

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
    await press(TEXT.addProfile);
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

  it('obeys the saved mute and volume on the lid and in the box', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    saveData({ profiles: makeProfiles('Anna'), settings: { muted: true, volume: 0.4 } });
    const { audio, container } = renderAppWithSound();
    expect(screen.getByRole('button', { name: TEXT.unmuteSound })).toBeDefined();

    now.mockReturnValue(1000);
    await fireEvent.click(screen.getByRole('button', { name: 'Anna' }));
    expect(audio.played).toHaveLength(0);
    await vi.waitFor(() => expect(container.querySelector('[data-lid-motion]')).toBeNull(), { timeout: 3000 });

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

describe('the way into a game', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  async function openBox(savedSnakes: ReturnType<typeof createSnakes> | null = null) {
    const [anna] = makeProfiles('Anna');
    const seenAnna = { ...celebrated({ ...anna, stars: 6 }), stars: 0 };
    saveData({ profiles: [{ ...seenAnna, savedGames: { snakes: savedSnakes, goose: null, memory: null } }] });
    const tap = createTapper();
    renderApp();
    await tap('Anna');
    return { tap, anna };
  }

  const screenName = () => window.history.state.screen.name;

  it('saves and navigates once on a double tap of start', async () => {
    const { tap } = await openBox();
    await tap(TEXT.snakesName);
    const save = vi.spyOn(Storage.prototype, 'setItem');
    const replace = vi.spyOn(window.history, 'replaceState');
    await tap(TEXT.boardSizes.small);
    const start = screen.getByRole('button', { name: TEXT.startGame });
    save.mockClear();

    await act(() => {
      start.click();
      start.click();
    });

    expect(save).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(screenName()).toBe('play');
  });

  it('goes back to the box from a started game, where the avatar still works', async () => {
    const { tap } = await openBox();
    await tap(TEXT.snakesName);
    await tap(TEXT.startGame);

    await tap(TEXT.backToBox);
    await vi.waitFor(() => expect(screenName()).toBe('box'));
    await tap(TEXT.leaveBox);

    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Anna' })).toBeDefined());
  });

  it('resumes the saved game without changing it', async () => {
    const [player] = makeProfiles('Anna');
    const saved = createSnakes('medium', [
      { kind: 'profile', profileId: player.id, avatar: 'cat', pawn: 'wood-cat' },
      { kind: 'bot', avatar: 'cow', pawn: 'wood-cow' },
    ]);
    const { tap } = await openBox(saved);
    await tap(TEXT.snakesName);

    await tap(TEXT.resumeGame);

    expect(screenName()).toBe('play');
    expect(JSON.parse(localStorage.getItem(DATA_KEY) as string).profiles[0].savedGames.snakes).toEqual(saved);
    expect(screen.queryByRole('button', { name: TEXT.startGame })).toBeNull();
  });

  it('keeps the game over on screen after the saved game is cleared', async () => {
    const [player] = makeProfiles('Anna');
    const saved = createSnakes('small', [
      { kind: 'profile', profileId: player.id, avatar: 'cat', pawn: 'wood-cat' },
      { kind: 'bot', avatar: 'cow', pawn: 'wood-cow' },
    ]);
    const { tap } = await openBox({ ...saved, positions: [39, 1] });
    await tap(TEXT.snakesName);
    await tap(TEXT.resumeGame);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    await tap(TEXT.rollDie);
    for (let elapsed = 0; elapsed < 3000; elapsed += 50) await act(() => {
      vi.advanceTimersByTime(50);
    });
    vi.useRealTimers();

    expect(JSON.parse(localStorage.getItem(DATA_KEY) as string).profiles[0].savedGames.snakes).toBeNull();
    expect(screen.getByRole('button', { name: TEXT.playAgain })).toBeDefined();
    expect(screen.queryByRole('button', { name: TEXT.startGame })).toBeNull();
    expect(screenName()).toBe('play');
  });

  it('closes a finished game found on opening the box and shows its stars', async () => {
    const [anna] = makeProfiles('Anna');
    const saved = createSnakes('small', [
      { kind: 'profile', profileId: anna.id, avatar: 'cat', pawn: 'wood-cat' },
      { kind: 'bot', avatar: 'cow', pawn: 'wood-cow' },
    ]);
    saveData({ profiles: [{ ...anna, savedGames: { snakes: { ...saved, winner: 0 }, goose: null, memory: null } }] });
    const tap = createTapper();
    renderApp();

    await tap('Anna');
    await tap(TEXT.backToBox);
    await tap(TEXT.myProfile);

    expect(screen.getByRole('img', { name: TEXT.levelStatus(2, 0, 4) })).toBeDefined();
    expect(JSON.parse(localStorage.getItem(DATA_KEY) as string).profiles[0].savedGames.snakes).toBeNull();
  });

  it('plays a goose game from the box and finds it again', async () => {
    const { tap } = await openBox();
    await tap(TEXT.gooseName);
    await tap(TEXT.startGame);
    const saved = () => JSON.parse(localStorage.getItem(DATA_KEY) as string).profiles[0].savedGames.goose;

    expect(saved()).toMatchObject({ size: 'small', positions: [1, 1], resting: [false, false], turn: 0, winner: null });
    await tap(TEXT.backToBox);
    await vi.waitFor(() => expect(screenName()).toBe('box'));
    await tap(TEXT.gooseName);

    expect(screen.getByRole('button', { name: TEXT.resumeGame })).toBeDefined();
  });

  it('closes a finished goose game found on opening the box', async () => {
    const [anna] = makeProfiles('Anna');
    const goose = createGoose('large', [
      { kind: 'profile', profileId: anna.id, avatar: 'cat', pawn: 'wood-cat' },
      { kind: 'bot', avatar: 'cow', pawn: 'wood-cow' },
    ]);
    saveData({ profiles: [{ ...anna, savedGames: { snakes: null, goose: { ...goose, winner: 0 }, memory: null } }] });
    const tap = createTapper();
    renderApp();

    await tap('Anna');

    const [stored] = JSON.parse(localStorage.getItem(DATA_KEY) as string).profiles;
    expect(stored).toMatchObject({ stars: 3, savedGames: { goose: null } });
  });

  it('sets the stars of the address once, when the box is first opened', async () => {
    window.history.replaceState(null, '', '/?stars=30');
    const { tap } = await openBox();
    await tap(TEXT.backToBox);
    await tap(TEXT.myProfile);
    expect(screen.getByRole('img', { name: TEXT.levelStatus(6, 0, 10) })).toBeDefined();
    await tap(TEXT.closeProfile);
    const stored = JSON.parse(localStorage.getItem(DATA_KEY) as string);
    stored.profiles[0].stars = 33;
    localStorage.setItem(DATA_KEY, JSON.stringify(stored));

    await tap(TEXT.leaveBox);
    await vi.waitFor(() => expect(document.querySelector('.box-screen')).toBeNull(), { timeout: 3000 });
    await tap('Anna');
    await tap(TEXT.backToBox);
    await tap(TEXT.myProfile);

    expect(screen.getByRole('img', { name: TEXT.levelStatus(6, 3, 10) })).toBeDefined();
  });

  it('shows the setup on a play route without a saved game', async () => {
    const { anna } = await openBox();

    await act(() => {
      window.history.replaceState({ screen: { name: 'play', game: 'snakes' }, profileId: anna.id }, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(screen.getByRole('button', { name: TEXT.startGame })).toBeDefined();
  });
});

describe('the lid of the box', () => {
  let tapOnScreen: ReturnType<typeof createTapper>;

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  async function traverse(navigate: () => unknown) {
    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await navigate();
    await advance(5);
    await popped;
  }

  const goBack = () => traverse(() => window.history.back());
  const goForward = () => traverse(() => window.history.forward());
  const tap = (name: string) => (name === TEXT.leaveBox ? traverse(() => tapOnScreen(name)) : tapOnScreen(name));

  function renderSaved(...names: string[]) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    saveData({ profiles: makeProfiles(...names) });
    tapOnScreen = createTapper();
    return renderApp();
  }

  async function openBoxOf(name: string) {
    const view = renderSaved(name);
    await tap(name);
    return view;
  }

  it('stays still on the first load', () => {
    const { container } = renderSaved('Anna');

    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    expect(container.querySelector('.box-lid')?.closest('[inert]')).toBeNull();
  });

  it('lifts the lid away and leaves only the box', async () => {
    const { container } = await openBoxOf('Anna');
    expect(container.querySelector('[data-lid-motion="opening"]')).not.toBeNull();
    expect(container.querySelector('.box-lid')?.closest('[inert]')).not.toBeNull();
    const view = container.querySelector<HTMLElement>('.child-view')!;
    expect(view.style.getPropertyValue('--lid-motion-duration')).toBe(`${LID_MOTION_MS}ms`);
    await advance(LID_MOTION_MS);
    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    expect(container.querySelector('.box-lid')).toBeNull();
  });

  it('closes the box from the exit and from the browser back button', async () => {
    for (const leave of [() => tap(TEXT.leaveBox), goBack]) {
      const { container, unmount } = await openBoxOf('Anna');
      await advance(LID_MOTION_MS);
      await leave();
      expect(container.querySelector('[data-lid-motion="closing"]')).not.toBeNull();
      await advance(LID_MOTION_MS);
      expect(container.querySelector('.box-screen')).toBeNull();
      expect(screen.getByRole('button', { name: 'Anna' })).toBeDefined();
      unmount();
    }
  });

  it('can still exit after going back and forward during the motion', async () => {
    const { container } = await openBoxOf('Anna');
    await advance(LID_MOTION_MS);
    await tap(TEXT.leaveBox);
    await goForward();
    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    await tap(TEXT.leaveBox);
    await advance(LID_MOTION_MS);
    expect(container.querySelector('.box-screen')).toBeNull();
  });

  it('comes back from a game to the open box without motion', async () => {
    const { container } = await openBoxOf('Anna');
    await advance(LID_MOTION_MS);
    await tap(TEXT.memoryName);
    await goBack();
    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    expect(container.querySelector('.box-screen')).not.toBeNull();
  });

  it('goes back to the open box without the lid', async () => {
    const { container } = await openBoxOf('Anna');
    await advance(LID_MOTION_MS);
    await tap(TEXT.myProfile);
    await tap(TEXT.myDrawer);

    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: TEXT.myDrawer }));
    expect(container.querySelector('[data-lid-motion]')).toBeNull();

    await traverse(() => tap(TEXT.back));

    expect(screen.getByRole('heading', { level: 1, name: TEXT.boxOf('Anna') })).toBeDefined();
    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    expect(container.querySelector('.box-lid')).toBeNull();
  });

  it('changes at once with reduced motion', async () => {
    stubMedia('(prefers-reduced-motion: reduce)');
    const { container } = await openBoxOf('Anna');
    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    expect(container.querySelector('.box-lid')).toBeNull();
  });

  it('gives the focus to the layer that arrives and keeps the other one inert', async () => {
    const { container } = await openBoxOf('Anna');
    const boxTitle = () => screen.getByRole('heading', { name: TEXT.boxOf('Anna') });
    const lidTitle = () => screen.getByRole('heading', { name: TEXT.appName });
    expect(document.activeElement).toBe(boxTitle());

    await advance(LID_MOTION_MS);
    await goBack();
    expect(document.activeElement).toBe(lidTitle());
    expect(container.querySelector('.box-screen')?.hasAttribute('inert')).toBe(true);
    expect(container.querySelector('.lid-screen')?.hasAttribute('inert')).toBe(false);

    await goForward();
    expect(document.activeElement).toBe(boxTitle());
  });

  it('cuts the opening short on the browser back button', async () => {
    const { container } = await openBoxOf('Anna');

    await goBack();

    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelector('[inert]')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: TEXT.appName }));
  });

  it('opens for a child just created, with the focus in the box', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    tapOnScreen = createTapper();
    const { container } = renderApp();
    await tap(TEXT.addProfile);
    await fireEvent.input(screen.getByLabelText(TEXT.nameLabel), { target: { value: 'Anna' } });
    await tap(TEXT.next);
    await tap(AVATAR_NAMES.cat);
    await tap(STYLE_NAMES.tin);

    expect(container.querySelector('[data-lid-motion="opening"]')).not.toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: TEXT.boxOf('Anna') }));
  });

  it('stays still when the child of the box does not exist', async () => {
    const { container } = renderSaved('Anna');

    await act(() => {
      window.history.replaceState({ screen: { name: 'box' }, profileId: 'gone' }, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(container.querySelector('[data-lid-motion]')).toBeNull();
    expect(container.querySelector('.box-screen')).toBeNull();
    expect(container.querySelector('.box-lid')).not.toBeNull();
  });

  it('closes the panel over the box as soon as the child leaves', async () => {
    stubMedia(PORTRAIT_QUERY);
    const { container } = await openBoxOf('Anna');
    await advance(LID_MOTION_MS);
    await tap(TEXT.myProfile);

    const panel = within(screen.getByRole('complementary', { name: TEXT.myProfile }));
    await traverse(() => tapOnScreen(panel.getByRole('button', { name: TEXT.leaveBox })));

    expect(container.querySelector('[data-lid-motion="closing"]')).not.toBeNull();
    expect(container.querySelector('.profile-panel')).toBeNull();
    expect(container.querySelector('.profile-shade')).toBeNull();
  });
});

describe('the level party', () => {
  let tap: ReturnType<typeof createTapper>;

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  const [anna, bruno] = makeProfiles('Anna', 'Bruno');
  const STARS_FOR_LEVEL = { 2: 2, 3: 6, 4: 12, 5: 20, 6: 30, 11: 80, 12: 90 } as const;
  const SHEET_LEVELS = [2, 4, 5, 6, 7, 9, 10, 12];

  const advance = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  async function leaveBox() {
    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await tap(TEXT.leaveBox);
    await advance(5);
    await popped;
    await advance(LID_MOTION_MS);
  }

  async function goBack() {
    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await act(() => window.history.back());
    await advance(5);
    await popped;
  }

  async function open(name: string) {
    await tap(name);
    await advance(LID_MOTION_MS);
  }

  function renderSaved(profiles: (typeof anna)[], storage?: Storage, sound?: SoundPlayer) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    saveData({ profiles });
    tap = createTapper();
    return renderApp(storage, sound);
  }

  async function openBoxWith(changes: Partial<typeof anna>, storage?: Storage) {
    const view = renderSaved([{ ...anna, ...changes }], storage);
    await open('Anna');
    return view;
  }

  const partyLevel = () => Number(document.querySelector('.party .big-shield')?.textContent ?? 0);
  const box = () => document.querySelector('.box-screen');
  const storedAnna = () => JSON.parse(localStorage.getItem(DATA_KEY) as string).profiles[0];

  function openBoxWithOverdueSheets() {
    const seen = celebrated({ ...anna, secondStyle: 'tin', stars: STARS_FOR_LEVEL[12] });
    return openBoxWith({
      ...seen,
      celebratedRewards: seen.celebratedRewards.filter((key) => !key.startsWith('sheet:')),
    });
  }

  async function openParcels() {
    for (const parcel of document.querySelectorAll('.parcel')) await tap(parcel);
    await tap(TEXT.next);
  }

  async function finishParty() {
    await openParcels();
    await advance(INTO_BACKPACK_MS);
  }

  it('shows the party before the open box', async () => {
    await openBoxWith({ stars: STARS_FOR_LEVEL[2] });

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: TEXT.levelParty('Anna', 2) }));
    expect(document.querySelector('.child-view > main.party')).not.toBeNull();
    expect(box()).toBeNull();
  });

  it('celebrates several levels from the lowest', async () => {
    await openBoxWith({ stars: STARS_FOR_LEVEL[4] });
    const levels = [];

    while (partyLevel()) {
      levels.push(partyLevel());
      await finishParty();
    }

    expect(levels).toEqual([2, 3, 4]);
  });

  it('opens the box when the parties are over', async () => {
    await openBoxWith({ stars: STARS_FOR_LEVEL[2] });

    await finishParty();

    expect(document.querySelector('.party')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: TEXT.boxOf('Anna') }));
    expect(storedAnna().celebratedLevel).toBe(2);
  });

  it('does not repeat a finished party', async () => {
    await openBoxWith({ stars: STARS_FOR_LEVEL[2] });
    await finishParty();
    await leaveBox();

    await open('Anna');

    expect(partyLevel()).toBe(0);
    expect(box()).not.toBeNull();
  });

  it('goes to the open box from home and shows the party again at the next opening', async () => {
    const { container } = await openBoxWith({ stars: STARS_FOR_LEVEL[2] });

    await tap(TEXT.backToBox);
    expect(box()).not.toBeNull();
    await tap(TEXT.myProfile);
    await tap(TEXT.myBackpack);
    await goBack();
    expect(partyLevel()).toBe(0);
    await tap(TEXT.memoryName);
    await goBack();
    expect(partyLevel()).toBe(0);
    await leaveBox();
    await open('Anna');
    expect(partyLevel()).toBe(2);

    await goBack();
    expect(container.querySelector('[data-lid-motion="closing"]')).not.toBeNull();
    expect(container.querySelector('main.party')?.hasAttribute('inert')).toBe(true);
    await advance(LID_MOTION_MS);
    expect(partyLevel()).toBe(0);
    expect(screen.getByRole('button', { name: 'Anna' })).toBeDefined();
    expect(storedAnna().celebratedLevel).toBe(1);
  });

  it('keeps the finished levels when left midway', async () => {
    await openBoxWith({ stars: STARS_FOR_LEVEL[3] });
    await finishParty();
    await tap(document.querySelector('.parcel')!);

    await tap(TEXT.backToBox);

    expect(box()).not.toBeNull();
    expect(storedAnna().celebratedLevel).toBe(2);
    await leaveBox();
    await open('Anna');
    expect(partyLevel()).toBe(3);
  });

  it('celebrates every overdue sheet once', async () => {
    await openBoxWithOverdueSheets();
    const levels = [];

    while (partyLevel()) {
      levels.push(partyLevel());
      expect(document.querySelectorAll('.parcel')).toHaveLength(1);
      await finishParty();
    }

    expect(levels).toEqual(SHEET_LEVELS);
    expect(box()).not.toBeNull();
    await leaveBox();
    await open('Anna');
    expect(partyLevel()).toBe(0);
  });

  it('keeps the finished sheet parties when left midway', async () => {
    await openBoxWithOverdueSheets();
    for (let finished = 0; finished < 3; finished += 1) await finishParty();
    expect(partyLevel()).toBe(SHEET_LEVELS[3]);

    await tap(TEXT.backToBox);

    expect(box()).not.toBeNull();
    await leaveBox();
    await open('Anna');
    const levels = [];
    while (partyLevel()) {
      levels.push(partyLevel());
      await finishParty();
    }
    expect(levels).toEqual(SHEET_LEVELS.slice(3));
  });

  it('keeps the party when home is pressed while the prizes jump into the backpack', async () => {
    await openBoxWith({ stars: STARS_FOR_LEVEL[2] });
    await openParcels();
    expect(document.querySelector('.into')).not.toBeNull();

    await tap(TEXT.backToBox);
    await advance(INTO_BACKPACK_MS);

    expect(box()).not.toBeNull();
    expect(storedAnna().celebratedLevel).toBe(1);
    await leaveBox();
    await open('Anna');
    expect(partyLevel()).toBe(2);
  });

  it('waits for the sibling to open the box', async () => {
    renderSaved([{ ...anna, stars: STARS_FOR_LEVEL[2] }, bruno]);

    await open('Bruno');
    expect(partyLevel()).toBe(0);
    expect(box()).not.toBeNull();
    await leaveBox();
    await open('Anna');

    expect(partyLevel()).toBe(2);
  });

  it('celebrates the third box after the second is chosen', async () => {
    await openBoxWith({ ...celebrated({ ...anna, stars: STARS_FOR_LEVEL[5] }), stars: STARS_FOR_LEVEL[11] });
    expect(partyLevel()).toBe(6);
    await openParcels();
    await tap(screen.getByRole('button', { name: STYLE_NAMES.tin }));
    await tap(TEXT.next);
    expect(document.querySelector('.into')).not.toBeNull();
    await advance(INTO_BACKPACK_MS);
    while (partyLevel() < 11) await finishParty();

    for (const parcel of document.querySelectorAll('.parcel')) await tap(parcel);

    expect(screen.getByRole('button', { name: STYLE_NAMES.print })).toBeDefined();
  });

  it('ends the party when saving fails', async () => {
    await openBoxWith({ stars: STARS_FOR_LEVEL[2] }, makeFullStorage());

    await finishParty();

    expect(box()).not.toBeNull();
    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
    await leaveBox();
    await open('Anna');
    expect(partyLevel()).toBe(0);
  });

  it('goes back to the lid when the child is gone', async () => {
    const { store } = await openBoxWith({ stars: STARS_FOR_LEVEL[2] });

    await act(() => store.update((data) => ({ ...data, profiles: [] })));

    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
    expect(document.querySelector('.party')).toBeNull();
  });

  const players: Seat[] = [
    { kind: 'profile', profileId: anna.id, avatar: 'cat', pawn: 'wood-cat' },
    { kind: 'guest', avatar: 'cow', pawn: 'silver-cow' },
  ];
  const memory = createMemory('small', players.slice(0, 1), () => 0);
  const almostWon: { [Game in GameId]: GameStates[Game] } = {
    snakes: { ...createSnakes('small', players), positions: [39, 1] },
    goose: { ...createGoose('small', players), positions: [20, 1] },
    memory: { ...memory, matchedBy: memory.cards.map((item) => (item === memory.cards[0] ? null : 0)) },
  };
  const GAME_NAMES = { snakes: TEXT.snakesName, goose: TEXT.gooseName, memory: TEXT.memoryName };
  const gift = (level: number) => screen.queryByRole('button', { name: TEXT.openParty(level) });
  const savedMemory = () => storedAnna().savedGames.memory;

  async function finishPairs() {
    const cards: string[] = savedMemory().cards;
    const matched: (number | null)[] = savedMemory().matchedBy;
    const left = cards.map((_, index) => index).filter((index) => matched[index] === null);
    left.sort((first, second) => cards[first].localeCompare(cards[second]));
    for (const index of left) await tap(document.querySelectorAll('.memory-card')[index]);
  }

  async function finishGame(game: GameId) {
    if (game === 'memory') await finishPairs();
    else await tap(TEXT.rollDie);
    for (let elapsed = 0; elapsed < 4000; elapsed += 50) await advance(50);
  }

  async function playToTheEnd(game: GameId, sound?: SoundPlayer) {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const savedGames = { snakes: null, goose: null, memory: null, [game]: almostWon[game] };
    renderSaved([{ ...anna, stars: 1, savedGames }], undefined, sound);
    await open('Anna');
    await tap(GAME_NAMES[game]);
    await tap(TEXT.resumeGame);
    await finishGame(game);
  }

  async function leavePartyForTheBox() {
    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await tap(TEXT.backToBox);
    await advance(5);
    await popped;
  }

  it.each(['snakes', 'goose', 'memory'] as const)(
    'opens the party from the end of a game and comes back to the two buttons (%s)',
    async (game) => {
      const sound = { unlock: vi.fn(), play: vi.fn(), setMuted: vi.fn(), setVolume: vi.fn() };
      const applauses = () => sound.play.mock.calls.filter(([id]) => id === 'applause').length;
      await playToTheEnd(game, sound);
      const { stars } = storedAnna();
      expect(screen.queryByRole('button', { name: TEXT.playAgain })).toBeNull();
      expect(screen.queryByText(TEXT.anotherGame)).toBeNull();

      await fireEvent.click(gift(2)!);
      expect(partyLevel()).toBe(0);
      await tap(TEXT.openParty(2));

      expect(partyLevel()).toBe(2);
      expect(document.querySelector('.child-view > main.party')).not.toBeNull();
      expect(document.querySelectorAll('main')).toHaveLength(1);
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: TEXT.levelParty('Anna', 2) }));

      await finishParty();

      expect(document.querySelector('.party')).toBeNull();
      expect(gift(2)).toBeNull();
      expect(screen.getByRole('button', { name: TEXT.playAgain })).toBeDefined();
      expect(screen.getByRole('button', { name: TEXT.backToBox })).toBeDefined();
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: GAMES[game].title }));
      expect(applauses()).toBe(1);
      expect(storedAnna().stars).toBe(stars);
    },
  );

  it('offers the box again after a second game with a new level', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const savedGames = { snakes: null, goose: null, memory: almostWon.memory };
    const { store } = renderSaved([{ ...anna, stars: 1, savedGames }]);
    await open('Anna');
    await tap(TEXT.memoryName);
    await tap(TEXT.resumeGame);
    await finishGame('memory');
    await tap(TEXT.openParty(2));
    await finishParty();

    await tap(TEXT.playAgain);
    await act(() => store.update((data) => updateProfile(data, anna.id, (profile) => ({ ...profile, stars: 5 }))));
    await finishGame('memory');

    expect(partyLevel()).toBe(0);
    expect(gift(3)).not.toBeNull();
  });

  it('celebrates two levels one after the other from the end of a game', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const savedGames = { snakes: null, goose: null, memory: almostWon.memory };
    const { store } = renderSaved([{ ...anna, stars: 1, savedGames }]);
    await open('Anna');
    await tap(TEXT.memoryName);
    await tap(TEXT.resumeGame);
    await act(() => store.update((data) => updateProfile(data, anna.id, (profile) => ({ ...profile, stars: 5 }))));
    await finishGame('memory');

    await tap(TEXT.openParty(2));
    expect(partyLevel()).toBe(2);
    await finishParty();
    expect(partyLevel()).toBe(3);
    await finishParty();

    expect(document.querySelector('.party')).toBeNull();
    expect(screen.getByText(TEXT.anotherGame)).toBeDefined();
    expect(screen.getByRole('button', { name: TEXT.playAgain })).toBeDefined();
    expect(screen.getByRole('button', { name: TEXT.backToBox })).toBeDefined();
    expect(storedAnna().celebratedLevel).toBe(3);
  });

  it('goes from the party to the open box with home', async () => {
    await playToTheEnd('memory');
    await tap(TEXT.openParty(2));

    await leavePartyForTheBox();

    expect(window.history.state.screen.name).toBe('box');
    expect(box()).not.toBeNull();
    expect(partyLevel()).toBe(0);
    expect(storedAnna().celebratedLevel).toBe(1);

    await tap(TEXT.memoryName);
    await tap(TEXT.startGame);
    await finishGame('memory');
    await tap(TEXT.openParty(2));

    expect(partyLevel()).toBe(2);
  });

  it('shows the party in the box after the browser back button', async () => {
    await playToTheEnd('memory');
    await tap(TEXT.openParty(2));

    await goBack();

    expect(window.history.state.screen.name).toBe('box');
    expect(partyLevel()).toBe(2);
    expect(document.querySelector('.child-view > main.party')).not.toBeNull();
    expect(document.querySelector('.final-sheet')).toBeNull();
  });
});

describe('a printable sheet', () => {
  const STARS_FOR_LEVEL_4 = 12;
  const recipe = SHEETS['recipe-1'].title;
  const openSheet = () => screen.queryByRole('region', { name: recipe });
  const lid = () => document.querySelector('.box-lid');
  const nextEvent = (name: string) =>
    new Promise<void>((resolve) => window.addEventListener(name, () => resolve(), { once: true }));
  const leaveSheet = async (tap: ReturnType<typeof createTapper>) => {
    const popped = nextEvent('popstate');
    await tap(TEXT.back);
    await act(() => popped);
  };

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  function renderAnna() {
    const [anna] = makeProfiles('Anna');
    saveData({ profiles: [celebrated({ ...anna, stars: STARS_FOR_LEVEL_4 })] });
    return { ...renderApp(), tap: createTapper() };
  }

  async function openFromDrawer() {
    const view = renderAnna();
    for (const name of ['Anna', TEXT.myProfile, TEXT.myDrawer, recipe]) await view.tap(name);
    return view;
  }

  it('opens a sheet from the direct address without a profile', async () => {
    window.history.replaceState(null, '', '/#foglio=recipe-1');
    const tap = createTapper();
    renderApp();

    expect(openSheet()).not.toBeNull();
    expect(lid()).toBeNull();
    expect(document.querySelector('.child-view')!.getAttribute('data-box-style')).toBe('tin');

    await tap(TEXT.back);

    expect(openSheet()).toBeNull();
    expect(lid()).not.toBeNull();
    expect(window.location.hash).toBe('');
  });

  it('opens a sheet that was not won from its address', () => {
    window.history.replaceState(null, '', '/#foglio=together-2');
    renderAnna();

    expect(screen.getByRole('region', { name: SHEETS['together-2'].title })).toBeDefined();
  });

  it('goes back to the lid when the child is gone', async () => {
    const { tap } = await openFromDrawer();
    saveData({ profiles: [] });

    await act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: DATA_KEY, storageArea: localStorage }));
    });
    expect(openSheet()).not.toBeNull();
    expect(lid()).toBeNull();

    await tap(TEXT.back);

    expect(openSheet()).toBeNull();
    expect(lid()).not.toBeNull();
    expect(window.history.state).toEqual({ screen: { name: 'picker' }, profileId: null });
  });

  it('finds the game again after an address opened during a game', async () => {
    const { tap } = renderAnna();
    for (const name of ['Anna', TEXT.snakesName, TEXT.startGame]) await tap(name);
    const saved = localStorage.getItem(DATA_KEY);

    const changed = nextEvent('hashchange');
    window.location.hash = '#foglio=recipe-1';
    await act(() => changed);
    expect(openSheet()).not.toBeNull();
    expect(localStorage.getItem(DATA_KEY)).toBe(saved);

    for (const name of [TEXT.back, 'Anna', TEXT.snakesName]) await tap(name);

    expect(screen.getByRole('button', { name: TEXT.resumeGame })).toBeDefined();
  });

  it('goes back from the sheet to the drawer', async () => {
    const { tap } = await openFromDrawer();
    expect(openSheet()).not.toBeNull();
    expect(window.location.hash).toBe('');

    await leaveSheet(tap);

    expect(openSheet()).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: TEXT.myDrawer })).toBeDefined();
  });
});
