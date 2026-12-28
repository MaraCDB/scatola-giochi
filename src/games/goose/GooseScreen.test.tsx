import { act, cleanup, fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundContext } from '../../audio/sound-context';
import { TEXT } from '../../content/text.it';
import type { GooseState } from '../../data/model';
import { DATA_KEY } from '../../data/storage';
import { createStore } from '../../data/store';
import { makeFullStorage, makeProfiles, renderWithStore, saveData } from '../../test/render-app';
import { saveGame } from '../shared/saved-games';
import { GooseScreen } from './GooseScreen';
import { createGoose } from './rules';

const TICK_MS = 50;
const [anna] = makeProfiles('Anna');
const owner = { kind: 'profile', profileId: anna.id, avatar: 'cat', pawn: 'silver-cat' } as const;
const againstGuest = createGoose('small', [owner, { kind: 'guest', avatar: 'cow', pawn: 'silver-cow' }]);
const againstBot = createGoose('small', [owner, { kind: 'bot', avatar: 'cow', pawn: 'silver-cow' }]);
const beforeTheBarn: GooseState = { ...againstGuest, positions: [8, 1] };
const annaResting: GooseState = { ...againstGuest, positions: [11, 1], resting: [true, false] };

let time = 0;

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  return act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function renderGame(initial: GooseState, ...rolls: number[]) {
  return renderGameOn(localStorage, initial, ...rolls);
}

function renderGameOn(storage: Storage, initial: GooseState, ...rolls: number[]) {
  saveData({ profiles: [{ ...anna, savedGames: { snakes: null, goose: initial, memory: null } }] });
  const sound = { unlock: vi.fn(), play: vi.fn(), setMuted: vi.fn(), setVolume: vi.fn() };
  const onLeave = vi.fn();
  const random = () => ((rolls.shift() ?? 1) - 0.5) / 6;
  const view = renderWithStore(
    <SoundContext.Provider value={sound}>
      <GooseScreen ownerId={anna.id} boxStyle="tin" initial={initial} onLeave={onLeave} random={random} />
    </SoundContext.Provider>,
    storage,
  );
  const played = () => sound.play.mock.calls.map(([id]) => id);
  return { ...view, onLeave, played };
}

function writeInAnotherTab(state: GooseState | null) {
  createStore(localStorage).update((data) => saveGame(data, anna.id, 'goose', state));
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

const storedProfile = () => JSON.parse(localStorage.getItem(DATA_KEY)!).profiles[0];
const saved = (): GooseState | null => storedProfile().savedGames.goose;
const pawnCells = () => [...document.querySelectorAll('.board-pawn')].map((pawn) => Number(pawn.getAttribute('data-cell')));
const die = () => screen.getByRole('button', { name: TEXT.rollDie });
const isDieUsable = () => die().getAttribute('aria-disabled') !== 'true';
const announcement = () => document.querySelector('[aria-live="polite"]')!.textContent;
const turnRowMarks = () => document.querySelectorAll('.turn-row .resting-mark');

describe('GooseScreen', () => {
  beforeEach(() => {
    time = 0;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(performance, 'now').mockImplementation(() => time);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('saves the turn and lands the pawn at once', async () => {
    renderGame(againstGuest, 1);

    await tap(TEXT.rollDie);

    expect(saved()).toMatchObject({ positions: [2, 1], turn: 1 });
    expect(pawnCells()).toEqual([2, 1]);
    expect(die().getAttribute('data-face')).toBe('1');
    expect(isDieUsable()).toBe(false);
    await wait(500);
    expect(announcement()).toBe(`${TEXT.turnResult('Anna', 1, 2)} ${TEXT.nextPlayer(TEXT.guest)}`);
    expect(isDieUsable()).toBe(true);
  });

  it('uses the phrases of each special cell', () => {
    expect([
      TEXT.gooseSpecial({ kind: 'goose' }, 4),
      TEXT.gooseSpecial({ kind: 'bridge', to: 12 }, 4),
      TEXT.gooseSpecial({ kind: 'barn' }, 4),
      TEXT.gooseSpecial({ kind: 'well' }, 4),
      TEXT.gooseSpecial({ kind: 'fence' }, 4),
      TEXT.gooseSpecial({ kind: 'maze', to: 39 }, 4),
      TEXT.gooseSpecial({ kind: 'puddle', to: 49 }, 4),
    ].map((parts) => parts.join(' '))).toEqual([
      'Un’oca! Avanti ancora di 4.',
      'Il ponte! Vai alla casella 12.',
      'Che bel fieno! Riposa un turno.',
      'Sei nel pozzo! Riposa un turno.',
      'Sei nel recinto! Riposa un turno.',
      'Che labirinto! Torna alla casella 39.',
      'Splash! Torna alla casella 49.',
    ]);
  });

  it('tells a chain of geese, with the first stop and every arrival', async () => {
    renderGame(againstGuest, 4);

    await tap(TEXT.rollDie);
    await wait(500);

    const goose = 'Un’oca! Avanti ancora di 4.';
    expect(pawnCells()).toEqual([13, 1]);
    expect(announcement()).toBe(
      `Anna fa 4 e arriva alla casella 5. ${goose} Arriva alla casella 9. ${goose} Arriva alla casella 13. Ora gioca Ospite.`,
    );
  });

  it('tells the jump of the bridge without a second arrival', async () => {
    renderGame(againstGuest, 5);

    await tap(TEXT.rollDie);
    await wait(500);

    expect(announcement()).toBe(
      'Anna fa 5 e arriva alla casella 6. Il ponte! Vai alla casella 12. Ora gioca Ospite.',
    );
  });

  it('marks a resting seat in the turn row', async () => {
    renderGame(beforeTheBarn, 3);

    await tap(TEXT.rollDie);
    await wait(500);

    expect(saved()).toMatchObject({ positions: [11, 1], resting: [true, false], turn: 1 });
    expect(turnRowMarks()).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Anna riposa' })).toBeTruthy();
    expect(screen.getByRole('img', { name: TEXT.guest })).toBeTruthy();
  });

  it('passes a resting seat by itself, without the die and without the hint', async () => {
    renderGame(annaResting, 4);

    expect(isDieUsable()).toBe(false);
    await tap(TEXT.rollDie);
    expect(saved()).toEqual(annaResting);
    await wait(1100);
    expect(saved()).toEqual(annaResting);
    await wait(100);

    expect(saved()).toMatchObject({ positions: [11, 1], resting: [false, false], turn: 1 });
    expect(announcement()).toBe(`Anna riposa. ${TEXT.nextPlayer(TEXT.guest)}`);
    expect(turnRowMarks()).toHaveLength(0);
    expect(isDieUsable()).toBe(true);
  });

  it('passes two resting seats one after the other', async () => {
    renderGame({ ...annaResting, resting: [true, true] });

    await wait(1200);
    expect(saved()).toMatchObject({ resting: [false, true], turn: 1 });
    await wait(1200);

    expect(saved()).toMatchObject({ resting: [false, false], turn: 0 });
    expect(isDieUsable()).toBe(true);
  });

  it('skips one turn only when the game is closed and opened again', async () => {
    renderGame(beforeTheBarn, 3);
    await tap(TEXT.rollDie);
    await wait(500);
    await tap(TEXT.rollDie);
    await wait(500);
    cleanup();

    renderGame(saved()!);
    await wait(1200);
    expect(saved()).toMatchObject({ positions: [11, 2], resting: [false, false], turn: 1 });
    cleanup();

    renderGame(saved()!, 1);
    await wait(5000);
    expect(saved()).toMatchObject({ resting: [false, false], turn: 1 });
    await tap(TEXT.rollDie);
    await wait(500);

    expect(isDieUsable()).toBe(true);
    expect(announcement()).toBe(`${TEXT.turnResult(TEXT.guest, 1, 3)} ${TEXT.nextPlayer('Anna')}`);
  });

  it('does not pass while the page is hidden', async () => {
    renderGame(annaResting);

    await setVisibility('hidden');
    await wait(6000);
    expect(saved()).toEqual(annaResting);
    expect(document.querySelector('.hint')).toBeNull();
    await setVisibility('visible');
    await wait(1150);
    expect(saved()).toEqual(annaResting);
    await wait(50);

    expect(saved()).toMatchObject({ resting: [false, false], turn: 1 });
  });

  it('keeps the saved game that changed while a seat was resting', async () => {
    renderGame(annaResting);
    const elsewhere: GooseState = { ...againstGuest, positions: [3, 4], turn: 1 };
    writeInAnotherTab(elsewhere);

    await wait(1200);

    expect(saved()).toEqual(elsewhere);
    expect(pawnCells()).toEqual([3, 4]);
    expect(announcement()).toBe(TEXT.nextPlayer(TEXT.guest));
  });

  it('leaves once when the saved game is gone', async () => {
    const { onLeave } = renderGame(annaResting);
    writeInAnotherTab(null);

    await wait(5000);

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(saved()).toBeNull();
  });

  it('keeps the saved game that changed before a roll', async () => {
    renderGame(againstGuest, 1);
    const elsewhere: GooseState = { ...againstGuest, positions: [3, 4], turn: 1 };
    writeInAnotherTab(elsewhere);

    await tap(TEXT.rollDie);

    expect(saved()).toEqual(elsewhere);
    expect(pawnCells()).toEqual([3, 4]);
  });

  it('passes when the data cannot be written', async () => {
    renderGameOn(makeFullStorage(), annaResting);

    await wait(1200);

    expect(announcement()).toBe(`Anna riposa. ${TEXT.nextPlayer(TEXT.guest)}`);
    expect(isDieUsable()).toBe(true);
  });

  it('lets the robot roll after a while', async () => {
    renderGame({ ...againstBot, turn: 1 }, 1);

    await wait(850);
    expect(saved()).toMatchObject({ positions: [1, 1] });
    await wait(50);

    expect(saved()).toMatchObject({ positions: [1, 2], turn: 0 });
  });

  it('does not let the robot roll while it rests', async () => {
    const { played } = renderGame({ ...againstBot, turn: 1, resting: [false, true] }, 1);

    await wait(1200);

    expect(saved()).toMatchObject({ positions: [1, 1], resting: [false, false], turn: 0 });
    expect(played()).toEqual([]);
  });

  it('ends the game, gives the stars once and starts again', async () => {
    const { played } = renderGame({ ...againstGuest, positions: [18, 1] }, 3);

    await tap(TEXT.rollDie);
    expect(saved()).toBeNull();
    expect(storedProfile().stars).toBe(1);
    await wait(500);

    const result = `${TEXT.congratulations(['Anna'])} ${TEXT.starsWon(1)}`;
    expect(announcement()).toBe(`${TEXT.turnResult('Anna', 3, 21)} ${result}`);
    expect(played()).toEqual(['die', 'step', 'applause']);
    expect(screen.getByRole('heading', { name: TEXT.congratulations(['Anna']) })).toBeTruthy();

    await tap(TEXT.playAgain);

    expect(saved()).toEqual(againstGuest);
    expect(storedProfile().stars).toBe(1);
    expect(pawnCells()).toEqual([1, 1]);
  });

  it('takes a saved seat on the last cell with no winner to the end', async () => {
    renderGame({ ...againstGuest, positions: [21, 1] }, 2);

    await tap(TEXT.rollDie);
    await wait(500);

    expect(saved()).toBeNull();
    expect(announcement()).toBe(
      `${TEXT.turnResult('Anna', 2, 21)} ${TEXT.congratulations(['Anna'])} ${TEXT.starsWon(1)}`,
    );
  });
});
