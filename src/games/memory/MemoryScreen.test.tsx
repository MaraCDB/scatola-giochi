import { act, fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundContext } from '../../audio/sound-context';
import { ITEM_NAMES, TEXT } from '../../content/text.it';
import { MEMORY_CARD_COUNTS, type MemoryState, type Seat } from '../../data/model';
import { DATA_KEY } from '../../data/storage';
import { createStore } from '../../data/store';
import { StoreContext } from '../../data/store-context';
import { stubMedia } from '../../test/media';
import { makeFullStorage, makeProfiles, renderApp, renderWithStore, saveData } from '../../test/render-app';
import { createSequence } from '../../test/random-sequence';
import { PORTRAIT_QUERY } from '../../ui/media';
import { PauseContext } from '../../ui/pause';
import { saveGame } from '../shared/saved-games';
import { MemoryScreen } from './MemoryScreen';
import { createMemory } from './rules';

const TICK_MS = 50;
const [anna] = makeProfiles('Anna');
const owner: Seat = { kind: 'profile', profileId: anna.id, avatar: 'cat', pawn: 'wood-cat' };
const guest: Seat = { kind: 'guest', avatar: 'cow', pawn: 'silver-cow' };
const dragon: Seat = { kind: 'guest', avatar: 'dragon', pawn: 'silver-dragon' };

function createGame(changes: Partial<MemoryState> = {}): MemoryState {
  return {
    size: 'small',
    seats: [owner, guest],
    cards: ['die', 'cat', 'die', 'yarn', 'cat', 'yarn'],
    matchedBy: [null, null, null, null, null, null],
    faceUp: [],
    turn: 0,
    ...changes,
  };
}

let time = 0;

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  return act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function stubOrientation(isPortraitAtStart: boolean) {
  const media = stubMedia(...(isPortraitAtStart ? [PORTRAIT_QUERY] : []));
  return (isPortrait: boolean) => media.set(PORTRAIT_QUERY, isPortrait);
}

function renderGame(initial: MemoryState, storage: Storage = localStorage) {
  saveData({ profiles: [{ ...anna, savedGames: { snakes: null, goose: null, memory: initial } }] });
  const sound = { unlock: vi.fn(), play: vi.fn(), setMuted: vi.fn(), setVolume: vi.fn() };
  const onLeave = vi.fn();
  const random = createSequence(2026);
  const gameScreen = (isPaused: boolean) => (
    <PauseContext.Provider value={isPaused}>
      <SoundContext.Provider value={sound}>
        <MemoryScreen ownerId={anna.id} boxStyle="tin" initial={initial} onLeave={onLeave} random={random} />
      </SoundContext.Provider>
    </PauseContext.Provider>
  );
  const view = renderWithStore(gameScreen(false), storage);
  const setPaused = (isPaused: boolean) =>
    view.rerender(<StoreContext.Provider value={view.store}>{gameScreen(isPaused)}</StoreContext.Provider>);
  const played = () => sound.play.mock.calls.map(([id]) => id);
  return { ...view, onLeave, played, setPaused };
}

function writeInAnotherTab(state: MemoryState | null) {
  createStore(localStorage).update((data) => saveGame(data, anna.id, 'memory', state));
}

async function tap(name: string) {
  time += 1000;
  await fireEvent.click(screen.getByRole('button', { name }));
}

const cards = () => [...document.querySelectorAll<HTMLButtonElement>('.memory-card')];

async function tapCards(...indexes: number[]) {
  for (const index of indexes) {
    time += 1000;
    await fireEvent.click(cards()[index]);
  }
}

async function wait(milliseconds: number) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += TICK_MS) await act(() => {
    vi.advanceTimersByTime(TICK_MS);
  });
}

const saved = (): MemoryState | null => JSON.parse(localStorage.getItem(DATA_KEY)!).profiles[0].savedGames.memory;
const labels = () => cards().map((card) => card.getAttribute('aria-label'));
const openCards = () => cards().flatMap((card, index) => (card.querySelector('.card-face') ? [index] : []));
const usableCards = () =>
  cards().flatMap((card, index) => (card.getAttribute('aria-disabled') === 'true' ? [] : [index]));
const hintedCards = () => cards().flatMap((card, index) => (card.querySelector('.hint') ? [index] : []));
const announcement = () => document.querySelector('[aria-live="polite"]')!.textContent;
const crownedSeats = () =>
  [...document.querySelectorAll('.final-row > li')].map((seat) => seat.hasAttribute('data-winner'));

describe('MemoryScreen', () => {
  beforeEach(() => {
    time = 0;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(performance, 'now').mockImplementation(() => time);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('saves each card at once and keeps the focus on it', async () => {
    renderGame(createGame());
    cards()[0].focus();

    await tapCards(0);

    expect(saved()).toEqual(createGame({ faceUp: [0] }));
    expect(openCards()).toEqual([0]);
    expect(labels()[0]).toBe(ITEM_NAMES.die);
    expect(usableCards()).toEqual([1, 2, 3, 4, 5]);
    expect(document.activeElement).toBe(cards()[0]);
    expect(cards()[0].disabled).toBe(false);
    expect(announcement()).toBe(TEXT.turnedCard(ITEM_NAMES.die));
  });

  it('keeps a covered item out of the labels and of the page', () => {
    renderGame(createGame());

    expect(labels()).toEqual([
      TEXT.coveredCard(1, 1),
      TEXT.coveredCard(1, 2),
      TEXT.coveredCard(1, 3),
      TEXT.coveredCard(2, 1),
      TEXT.coveredCard(2, 2),
      TEXT.coveredCard(2, 3),
    ]);
    expect(document.querySelectorAll('.memory-card .artwork')).toHaveLength(0);
    expect(openCards()).toEqual([]);
  });

  it('turns a mismatch back after 1.5 seconds', async () => {
    renderGame(createGame());

    await tapCards(0, 1);
    await wait(1450);

    expect(openCards()).toEqual([0, 1]);
    expect(announcement()).toBe(TEXT.turnedCard(ITEM_NAMES.cat));
    await wait(50);
    expect(openCards()).toEqual([]);
    expect(saved()).toEqual(createGame({ turn: 1 }));
    expect(announcement()).toBe(TEXT.nextPlayer(TEXT.guest));
    expect(usableCards()).toHaveLength(6);
  });

  it('resumes with two wrong cards still open and turns them back', async () => {
    const { played } = renderGame(createGame({ faceUp: [0, 1] }));

    expect(openCards()).toEqual([0, 1]);
    expect(usableCards()).toEqual([]);
    await wait(1500);

    expect(openCards()).toEqual([]);
    expect(saved()).toEqual(createGame({ turn: 1 }));
    expect(played()).toEqual([]);
  });

  it('waits to turn a mismatch back while the page is hidden', async () => {
    renderGame(createGame());
    await tapCards(0, 1);
    await wait(1000);

    await setVisibility('hidden');
    await wait(5000);

    expect(openCards()).toEqual([0, 1]);
    await setVisibility('visible');
    await wait(1450);
    expect(openCards()).toEqual([0, 1]);
    await wait(50);
    expect(openCards()).toEqual([]);
  });

  it('keeps two different cards face up while paused', async () => {
    const { setPaused } = renderGame(createGame());
    await tapCards(0, 1);

    await setPaused(true);
    await wait(10_000);

    expect(saved()!.faceUp).toHaveLength(2);
    await setPaused(false);
    await wait(1450);
    expect(saved()!.faceUp).toHaveLength(2);
    await wait(50);
    expect(saved()!.faceUp).toEqual([]);
  });

  it('ignores a third card while two are open', async () => {
    const { played } = renderGame(createGame());

    await tapCards(0, 1, 3);

    expect(saved()).toEqual(createGame({ faceUp: [0, 1] }));
    expect(openCards()).toEqual([0, 1]);
    expect(usableCards()).toEqual([]);
    expect(played()).toEqual(['flip', 'flip']);
  });

  it('plays the pop sound on a pair and nothing on a mismatch', async () => {
    const { played } = renderGame(createGame());

    await tapCards(0, 2);

    expect(played()).toEqual(['flip', 'flip', 'pop']);
    expect(saved()).toEqual(createGame({ matchedBy: [0, null, 0, null, null, null] }));
    expect(openCards()).toEqual([0, 2]);
    expect(announcement()).toBe(
      `${TEXT.turnedCard(ITEM_NAMES.die)} ${TEXT.pairFound} ${TEXT.playsAgain('Anna')}`,
    );
    await tapCards(1, 3);
    await wait(2000);
    expect(played()).toEqual(['flip', 'flip', 'pop', 'flip', 'flip']);
  });

  it('marks a found pair with who found it, only with more than one player', async () => {
    renderGame(createGame({ turn: 1 }));

    await tapCards(0, 2);

    expect(labels()[0]).toBe(TEXT.foundCard(ITEM_NAMES.die, TEXT.guest));
    expect(document.querySelectorAll('.card-finder')).toHaveLength(2);
  });

  it('leaves a found pair without a mark when the player is alone', async () => {
    renderGame(createGame({ seats: [owner] }));

    await tapCards(0, 2);

    expect(labels()[0]).toBe(ITEM_NAMES.die);
    expect(document.querySelector('.card-finder')).toBeNull();
  });

  it('points the finger at the first covered card, only while one can be turned', async () => {
    renderGame(createGame({ matchedBy: [0, null, 0, null, null, null] }));
    await wait(5000);

    expect(hintedCards()).toEqual([1]);
    await tapCards(1);
    expect(hintedCards()).toEqual([3]);
    await tapCards(3);
    expect(hintedCards()).toEqual([]);
  });

  it('reaches the end alone', async () => {
    const { played } = renderGame(createGame({ seats: [owner] }));

    await tapCards(0, 2, 1, 4, 3, 5);

    expect(saved()).toBeNull();
    await wait(850);
    expect(openCards()).toHaveLength(6);
    expect(screen.queryByRole('button', { name: TEXT.playAgain })).toBeNull();
    await wait(50);
    expect(crownedSeats()).toEqual([true]);
    expect(played().at(-1)).toBe('applause');
    expect(announcement()).toBe(`${TEXT.congratulations(['Anna'])} ${TEXT.starsWon(1)}`);
    expect(screen.getByRole('img', { name: TEXT.starsWon(1) })).toBeDefined();
    expect(JSON.parse(localStorage.getItem(DATA_KEY)!).profiles[0].stars).toBe(1);

    await tap(TEXT.playAgain);

    expect(cards()).toHaveLength(6);
    expect(openCards()).toEqual([]);
    expect(saved()).toMatchObject({ size: 'small', seats: [owner], faceUp: [], turn: 0 });
  });

  it('reaches the end and counts the star when saving fails', async () => {
    const initial = createGame({ seats: [owner], matchedBy: [0, 0, 0, null, 0, null] });
    const { store } = renderGame(initial, makeFullStorage());

    await tapCards(3, 5);
    await wait(900);

    expect(saved()).toEqual(initial);
    expect(crownedSeats()).toEqual([true]);
    expect(screen.getByRole('button', { name: TEXT.playAgain })).toBeDefined();
    expect(store.get().profiles[0].stars).toBe(1);
  });

  it('crowns every tied player', async () => {
    renderGame(createGame({ seats: [owner, guest, dragon], matchedBy: [0, 1, 0, null, 1, null], turn: 2 }));

    await tapCards(3, 5);
    await wait(900);

    expect(crownedSeats()).toEqual([true, true, true]);
    const tie = TEXT.congratulations(['Anna', `${TEXT.guest} 1`, `${TEXT.guest} 2`]);
    expect(announcement()).toBe(`${tie} ${TEXT.starsWon(1)}`);
  });

  it('follows the screen when it turns, in the grid and in the labels', async () => {
    const turnScreen = stubOrientation(false);
    renderGame(createGame());
    const grid = () => document.querySelector<HTMLElement>('.memory-grid')!.style.getPropertyValue('--columns');
    const last = cards()[5];
    expect(grid()).toBe('3');

    await turnScreen(true);

    expect(grid()).toBe('2');
    expect(cards()[5]).toBe(last);
    expect(labels()[2]).toBe(TEXT.coveredCard(2, 1));
    expect(labels()[5]).toBe(TEXT.coveredCard(3, 2));
    await turnScreen(false);
    expect(labels()[5]).toBe(TEXT.coveredCard(2, 3));
  });

  it('takes over a newer game instead of writing over it, and turns its wrong cards back', async () => {
    const newer = createGame({ matchedBy: [null, 1, null, null, 1, null], faceUp: [0, 3], turn: 1 });
    const { played } = renderGame(createGame());
    writeInAnotherTab(newer);

    await tapCards(5);

    expect(saved()).toEqual(newer);
    expect(openCards()).toEqual([0, 1, 3, 4]);
    expect(played()).toEqual([]);
    await wait(1500);
    expect(saved()).toEqual({ ...newer, faceUp: [], turn: 0 });
    expect(openCards()).toEqual([1, 4]);
  });

  it('goes back to the box when the game was ended in another tab', async () => {
    const { onLeave } = renderGame(createGame());
    writeInAnotherTab(null);

    await tapCards(0);

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(saved()).toBeNull();
  });
});

describe('Memory in the app', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  async function openBox(memory: MemoryState | null = null) {
    saveData({ profiles: [{ ...anna, savedGames: { snakes: null, goose: null, memory } }] });
    time = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => time);
    renderApp();
    await tap('Anna');
    await tap(TEXT.memoryName);
  }

  it('starts a game of one player from the setup, without a robot', async () => {
    await openBox();
    expect(screen.queryByRole('button', { name: TEXT.robot })).toBeNull();

    await tap(TEXT.startGame);

    expect(cards()).toHaveLength(6);
    expect(saved()).toMatchObject({ size: 'small', seats: [owner], faceUp: [], turn: 0 });
  });

  it('offers the game left half way with its found pairs face up', async () => {
    await openBox(createGame({ matchedBy: [0, null, 0, null, null, null], faceUp: [1] }));
    const picture = screen.getByRole('button', { name: TEXT.resumeGame });

    expect(picture.querySelectorAll('.picture-card')).toHaveLength(6);
    expect(picture.querySelectorAll('.card-face')).toHaveLength(2);
    expect(picture.querySelectorAll('.card-back')).toHaveLength(4);
    await tap(TEXT.resumeGame);
    expect(openCards()).toEqual([0, 1, 2]);
  });

  it('shows the small size on the new game picture, even with a larger game saved', async () => {
    await openBox(createMemory('large', [owner], createSequence(2026)));
    const picture = screen.getByRole('button', { name: TEXT.newGame });

    expect(picture.querySelectorAll('.picture-card')).toHaveLength(MEMORY_CARD_COUNTS.small);
  });
});
