import { act, fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { SoundContext } from '../../audio/sound-context';
import { TEXT } from '../../content/text.it';
import type { GameSize, SnakesState } from '../../data/model';
import { DATA_KEY } from '../../data/storage';
import { createStore } from '../../data/store';
import { StoreContext } from '../../data/store-context';
import { celebrated, makeFullStorage, makeProfiles, renderWithStore, saveData } from '../../test/render-app';
import { PauseContext } from '../../ui/pause';
import { placeOnCell } from '../shared/PathBoard';
import { saveGame } from '../shared/saved-games';
import { boardShape } from './path';
import { createSnakes } from './rules';
import { SnakesScreen } from './SnakesScreen';

const TICK_MS = 50;
const [anna] = makeProfiles('Anna');
const annaWithSeenParties = { ...celebrated({ ...anna, stars: 6 }), stars: 0 };
const owner = { kind: 'profile', profileId: anna.id, avatar: 'cat', pawn: 'silver-cat' } as const;
const againstBot = createSnakes('small', [owner, { kind: 'bot', avatar: 'cow', pawn: 'silver-cow' }]);
const againstGuest = createSnakes('small', [owner, { kind: 'guest', avatar: 'cow', pawn: 'silver-cow' }]);

let time = 0;

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  return act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function preferReducedMotion() {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
}

function renderGame(initial: SnakesState, ...rolls: number[]) {
  return renderGameOn(localStorage, initial, ...rolls);
}

function renderGameOn(storage: Storage, initial: SnakesState, ...rolls: number[]) {
  saveData({ profiles: [{ ...annaWithSeenParties, savedGames: { snakes: initial, goose: null, memory: null } }] });
  const sound = { unlock: vi.fn(), play: vi.fn(), setMuted: vi.fn(), setVolume: vi.fn() };
  const onLeave = vi.fn();
  const random = () => ((rolls.shift() ?? 1) - 0.5) / 6;
  const gameScreen = (isPaused: boolean) => (
    <PauseContext.Provider value={isPaused}>
      <SoundContext.Provider value={sound}>
        <SnakesScreen
          ownerId={anna.id}
          boxStyle="tin"
          initial={initial}
          party={null}
          onCelebrate={vi.fn()}
          onLeave={onLeave}
          random={random}
        />
      </SoundContext.Provider>
    </PauseContext.Provider>
  );
  const view = renderWithStore(gameScreen(false), storage);
  const setPaused = (isPaused: boolean) =>
    view.rerender(<StoreContext.Provider value={view.store}>{gameScreen(isPaused)}</StoreContext.Provider>);
  const played = () => sound.play.mock.calls.map(([id]) => id);
  return { ...view, onLeave, played, setPaused };
}

function writeInAnotherTab(state: SnakesState | null) {
  createStore(localStorage).update((data) => saveGame(data, anna.id, 'snakes', state));
}

async function tap(name: string) {
  time += 1000;
  await fireEvent.click(screen.getByRole('button', { name }));
}

async function wait(milliseconds: number) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += TICK_MS) await act(() => {
    vi.advanceTimersByTime(TICK_MS);
  });
}

const saved = (): SnakesState | null => JSON.parse(localStorage.getItem(DATA_KEY)!).profiles[0].savedGames.snakes;
const pawnCells = () => [...document.querySelectorAll('.board-pawn')].map((pawn) => Number(pawn.getAttribute('data-cell')));
const die = () => screen.getByRole('button', { name: TEXT.rollDie });
const isDieUsable = () => die().getAttribute('aria-disabled') !== 'true';
const announcement = () => document.querySelector('[aria-live="polite"]')!.textContent;
const finger = () => document.querySelector('.hint');

function watchAnimate() {
  const animate = vi.fn<(keyframes: Keyframe[], options: KeyframeAnimationOptions) => { cancel: () => void }>(() => ({
    cancel: vi.fn(),
  }));
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate });
  onTestFinished(() => {
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
  });
  return animate;
}

const toPoint = ({ left, top }: Keyframe) => ({ x: parseFloat(String(left)), y: parseFloat(String(top)) });

function expectOnCell(keyframe: Keyframe, size: GameSize, cell: number) {
  const { left, top } = placeOnCell(boardShape(size), cell, 0, 1);
  expect(toPoint(keyframe).x).toBeCloseTo(left * 100);
  expect(toPoint(keyframe).y).toBeCloseTo(top * 100);
}

describe('SnakesScreen', () => {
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

  it('saves the turn before the pawn moves', async () => {
    renderGame(againstGuest, 4);

    await tap(TEXT.rollDie);

    expect(saved()).toMatchObject({ positions: [5, 1], turn: 1 });
    expect(pawnCells()).toEqual([1, 1]);
    expect(die().getAttribute('data-face')).toBe('4');
    await wait(500);
    expect(pawnCells()).toEqual([2, 1]);
    await wait(750);
    expect(pawnCells()).toEqual([5, 1]);
    await wait(250 + 500);
    expect(announcement()).toBe(`${TEXT.turnResult('Anna', 4, 5)} ${TEXT.nextPlayer(TEXT.guest)}`);
    expect(isDieUsable()).toBe(true);
  });

  it('ignores taps while the pawn moves', async () => {
    renderGame(againstGuest, 4, 4);
    await tap(TEXT.rollDie);
    await wait(600);

    expect(isDieUsable()).toBe(false);
    await tap(TEXT.rollDie);

    expect(saved()).toMatchObject({ positions: [5, 1], turn: 1 });
  });

  it('plays one turn on a double tap of the die', async () => {
    const { played } = renderGame(againstGuest, 4, 4);
    time += 1000;

    await act(() => {
      die().click();
      die().click();
    });

    expect(saved()).toMatchObject({ positions: [5, 1], turn: 1 });
    expect(played()).toEqual(['die']);
  });

  it('lets the bot play by itself', async () => {
    const { played } = renderGame(againstBot, 4, 3);
    await tap(TEXT.rollDie);
    await wait(2000);
    expect(isDieUsable()).toBe(false);
    await tap(TEXT.rollDie);
    expect(saved()).toMatchObject({ positions: [5, 1], turn: 1 });

    await wait(900);

    expect(saved()).toMatchObject({ positions: [5, 4], turn: 0 });
    expect(played()).toEqual(['die', 'step', 'step', 'step', 'step', 'die']);
  });

  it('resumes on the bot turn', async () => {
    renderGame({ ...againstBot, turn: 1 }, 4);

    await wait(850);
    expect(saved()).toMatchObject({ turn: 1 });
    await wait(50);

    expect(saved()).toMatchObject({ positions: [1, 5], turn: 0 });
  });

  it('waits for the page to be visible before the bot plays', async () => {
    await setVisibility('hidden');
    const { played } = renderGame({ ...againstBot, turn: 1 }, 4);

    await wait(3000);
    expect(saved()).toMatchObject({ turn: 1 });
    await setVisibility('visible');
    await wait(900);

    expect(saved()).toMatchObject({ positions: [1, 5], turn: 0 });
    expect(played()).toEqual(['die']);
  });

  it('keeps the robot still while paused', async () => {
    const { setPaused } = renderGame({ ...againstBot, turn: 1 }, 4);

    await setPaused(true);
    await wait(10_000);

    expect(saved()).toMatchObject({ positions: [1, 1], turn: 1 });
    await setPaused(false);
    await wait(850);
    expect(saved()).toMatchObject({ turn: 1 });
    await wait(50);
    expect(saved()).toMatchObject({ positions: [1, 5], turn: 0 });
  });

  it('keeps quiet while a move goes on in a hidden page', async () => {
    const { played } = renderGame(againstGuest, 4);
    await tap(TEXT.rollDie);

    await setVisibility('hidden');
    await wait(2000);

    expect(pawnCells()).toEqual([5, 1]);
    expect(played()).toEqual(['die']);
  });

  it('climbs a ladder without a sound of its own', async () => {
    const { played } = renderGame(againstGuest, 2);
    await tap(TEXT.rollDie);
    await wait(1000);
    expect(pawnCells()).toEqual([12, 1]);

    await wait(700 + 500);

    expect(announcement()).toContain(`${TEXT.turnResult('Anna', 2, 3)} ${TEXT.ladderJump(12)}`);
    expect(played()).toEqual(['die', 'step', 'step']);
  });

  it('goes up a ladder along its drawing, from cell to cell', async () => {
    const animate = watchAnimate();
    renderGame(againstGuest, 2);
    await tap(TEXT.rollDie);

    await wait(1000);

    expect(animate).toHaveBeenCalledWith(expect.any(Array), { duration: 650, easing: 'linear' });
    const [keyframes] = animate.mock.calls[0];
    expect(keyframes).toHaveLength(17);
    expectOnCell(keyframes[0], 'small', 3);
    expectOnCell(keyframes[16], 'small', 12);
  });

  it('goes up a ladder of the large board along its own drawing', async () => {
    const animate = watchAnimate();
    renderGame({ ...againstGuest, size: 'large' }, 2);
    await tap(TEXT.rollDie);

    await wait(1000);

    const [keyframes] = animate.mock.calls[0];
    expectOnCell(keyframes[0], 'large', 3);
    expectOnCell(keyframes[16], 'large', 20);
  });

  it('goes down a slide along its bend', async () => {
    const animate = watchAnimate();
    renderGame({ ...againstGuest, positions: [31, 1] }, 2);
    await tap(TEXT.rollDie);

    await wait(1000);

    expect(document.querySelector('[data-jumping]')!.getAttribute('data-cell')).toBe('16');
    expect(animate).toHaveBeenCalledWith(expect.any(Array), { duration: 850, easing: 'ease-in' });
    const [keyframes] = animate.mock.calls[0];
    expect(keyframes).toHaveLength(17);
    expectOnCell(keyframes[0], 'small', 33);
    expectOnCell(keyframes[16], 'small', 16);
    const [first, last] = [toPoint(keyframes[0]), toPoint(keyframes[16])];
    const distances = keyframes.map((keyframe) => {
      const { x, y } = toPoint(keyframe);
      const cross = (last.x - first.x) * (y - first.y) - (last.y - first.y) * (x - first.x);
      return Math.abs(cross) / Math.hypot(last.x - first.x, last.y - first.y);
    });
    expect(Math.max(...distances)).toBeGreaterThan(1);
    await wait(900 + 500);
    expect(document.querySelector('[data-jumping]')).toBeNull();
    expect(announcement()).toContain(TEXT.slideJump(16));
  });

  it('reaches the end of a slide and plays on where the browser cannot animate', async () => {
    renderGame({ ...againstGuest, positions: [11, 1] }, 2);
    await tap(TEXT.rollDie);

    await wait(2500);

    expect(pawnCells()).toEqual([2, 1]);
    expect(isDieUsable()).toBe(true);
  });

  it('goes straight to the foot of a slide with reduced motion', async () => {
    preferReducedMotion();
    const animate = watchAnimate();
    renderGame({ ...againstGuest, positions: [11, 1] }, 2);

    await tap(TEXT.rollDie);

    expect(pawnCells()).toEqual([2, 1]);
    expect(animate).not.toHaveBeenCalled();
  });

  it('shows the hint after five seconds and hides it on touch', async () => {
    renderGame(againstGuest);

    await wait(4950);
    expect(finger()).toBeNull();
    await wait(50);
    expect(finger()!.getAttribute('aria-hidden')).toBe('true');

    await act(() => {
      fireEvent.pointerDown(document.body);
    });
    expect(finger()).toBeNull();
  });

  it('shows no hint while the robot is to play', async () => {
    await setVisibility('hidden');
    renderGame({ ...againstBot, turn: 1 });

    await wait(6000);

    expect(finger()).toBeNull();
  });

  it('crowns the winner and clears the saved game', async () => {
    const { played } = renderGame({ ...againstGuest, positions: [39, 1] }, 1);
    expect(document.querySelector('.final-scene')).toBeNull();

    await tap(TEXT.rollDie);
    expect(saved()).toBeNull();
    await wait(500 + 250 + 500);

    const crowned = [...document.querySelectorAll('.final-row > li')].map((seat) => seat.hasAttribute('data-winner'));
    expect(crowned).toEqual([true, false]);
    expect(document.querySelector('.final-scene > .artwork')!.getAttribute('src')).toContain('farm-end');
    expect(announcement()).toContain(`${TEXT.congratulations(['Anna'])} ${TEXT.starsWon(2)}`);
    expect(screen.getByRole('img', { name: TEXT.starsWon(2) }).querySelectorAll('.icon')).toHaveLength(2);
    expect(JSON.parse(localStorage.getItem(DATA_KEY)!).profiles[0].stars).toBe(2);
    expect(played()).toEqual(['die', 'step', 'applause']);
    expect(screen.getAllByRole('button', { name: TEXT.backToBox })).toHaveLength(1);
  });

  it('ends the game of a pawn saved on the last cell without winner', async () => {
    renderGame({ ...againstGuest, positions: [40, 1] }, 3);

    await tap(TEXT.rollDie);
    await wait(1000);

    expect(saved()).toBeNull();
    expect(screen.getByRole('button', { name: TEXT.playAgain })).toBeDefined();
  });

  it('shows the end of a saved game that already has a winner, in silence', async () => {
    const { played } = renderGame({ ...againstGuest, positions: [1, 40], turn: 1, winner: 1 });

    await wait(1000);

    expect(screen.getByRole('button', { name: TEXT.playAgain })).toBeDefined();
    expect(announcement()).toBe(`${TEXT.congratulations([TEXT.guest])} ${TEXT.starsWon(2)}`);
    expect(played()).toEqual([]);
  });

  it('saves a new game on play again', async () => {
    renderGame({ ...againstGuest, positions: [39, 1] }, 1);
    await tap(TEXT.rollDie);
    await wait(1250);

    await tap(TEXT.playAgain);

    expect(saved()).toEqual(againstGuest);
    expect(pawnCells()).toEqual([1, 1]);
    expect(die().getAttribute('data-face')).toBe('6');
    expect(isDieUsable()).toBe(true);
  });

  it('ignores the taps left over from the last turn when the game ends', async () => {
    const { onLeave } = renderGame({ ...againstGuest, positions: [39, 1] }, 1);
    await tap(TEXT.rollDie);
    await wait(1250);

    await fireEvent.click(screen.getByRole('button', { name: TEXT.playAgain }));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.backToBox }));

    expect(saved()).toBeNull();
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('leaves without error in the middle of a move', async () => {
    const { onLeave, unmount, played } = renderGame(againstBot, 4);
    await tap(TEXT.rollDie);
    await wait(600);

    await tap(TEXT.backToBox);
    await tap(TEXT.backToBox);
    const writes = vi.spyOn(Storage.prototype, 'setItem');
    const soundsBefore = played().length;
    unmount();
    await wait(5000);

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(writes).not.toHaveBeenCalled();
    expect(played()).toHaveLength(soundsBefore);
  });

  it('does not let the robot roll once the child has left', async () => {
    renderGame({ ...againstBot, turn: 1 });

    await tap(TEXT.backToBox);
    await wait(2000);

    expect(saved()).toMatchObject({ positions: [1, 1], turn: 1 });
  });

  it('moves at once with reduced motion', async () => {
    preferReducedMotion();
    const { played } = renderGame(againstBot, 4, 3);

    await tap(TEXT.rollDie);

    expect(pawnCells()).toEqual([5, 1]);
    expect(die().getAttribute('data-face')).toBe('4');
    expect(document.querySelector('[data-arrived]')).not.toBeNull();
    expect(played()).toEqual(['die', 'step']);
    await wait(500 + 850);
    expect(saved()).toMatchObject({ turn: 1 });
    await wait(50);
    expect(saved()).toMatchObject({ positions: [5, 4], turn: 0 });
  });

  it('does not overwrite a newer game with an old roll, and takes it over', async () => {
    const newer = createSnakes('medium', [owner, { kind: 'guest', avatar: 'dragon', pawn: 'silver-dragon' }, { kind: 'bot', avatar: 'cow', pawn: 'silver-cow' }]);
    const elsewhere = { ...newer, positions: [9, 12, 20], turn: 1 };
    const { played, onLeave } = renderGame(againstGuest, 4, 2);
    writeInAnotherTab(elsewhere);

    await tap(TEXT.rollDie);
    await wait(2000);

    expect(saved()).toEqual(elsewhere);
    expect(pawnCells()).toEqual([9, 12, 20]);
    expect(die().getAttribute('data-face')).toBe('6');
    expect(announcement()).toBe(TEXT.nextPlayer(TEXT.guest));
    expect(isDieUsable()).toBe(true);
    expect(played()).toEqual([]);
    expect(onLeave).not.toHaveBeenCalled();

    await tap(TEXT.rollDie);
    expect(saved()).toMatchObject({ positions: [9, 14, 20], turn: 2 });
  });

  it('lets the robot play on from a game taken over on its turn', async () => {
    renderGame({ ...againstBot, turn: 1 }, 4, 3);
    writeInAnotherTab({ ...againstBot, positions: [7, 20], turn: 1 });

    await wait(900);
    expect(saved()).toMatchObject({ positions: [7, 20], turn: 1 });
    await wait(900);

    expect(saved()).toMatchObject({ positions: [7, 23], turn: 0 });
  });

  it('goes back to the box, without bringing back a game finished elsewhere', async () => {
    const { played, onLeave } = renderGame(againstGuest, 4, 4);
    writeInAnotherTab(null);

    await tap(TEXT.rollDie);
    await tap(TEXT.rollDie);
    await wait(2000);

    expect(saved()).toBeNull();
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(played()).toEqual([]);
  });

  it('takes a game started elsewhere instead of overwriting it on play again', async () => {
    renderGame({ ...againstGuest, positions: [39, 1] }, 1);
    await tap(TEXT.rollDie);
    await wait(1250);
    const elsewhere = { ...againstBot, positions: [8, 3] };
    writeInAnotherTab(elsewhere);

    await tap(TEXT.playAgain);

    expect(saved()).toEqual(elsewhere);
    expect(pawnCells()).toEqual([8, 3]);
    expect(isDieUsable()).toBe(true);
  });

  it('starts again from a saved game that already has a winner', async () => {
    renderGame({ ...againstGuest, positions: [1, 40], turn: 1, winner: 1 });

    await tap(TEXT.playAgain);

    expect(saved()).toEqual(againstGuest);
    expect(pawnCells()).toEqual([1, 1]);
  });

  it('goes on after another tab changed something else', async () => {
    renderGame(againstGuest, 4);
    createStore(localStorage).update((data) => ({ ...data, settings: { ...data.settings, muted: true } }));

    await tap(TEXT.rollDie);

    expect(saved()).toMatchObject({ positions: [5, 1], turn: 1 });
  });

  it('goes on when saving fails', async () => {
    const { onLeave } = renderGameOn(makeFullStorage(), againstGuest, 4, 2);

    await tap(TEXT.rollDie);
    await wait(2000);
    await tap(TEXT.rollDie);
    await wait(2500);

    expect(pawnCells()).toEqual([5, 12]);
    expect(isDieUsable()).toBe(true);
    expect(onLeave).not.toHaveBeenCalled();
  });
});
