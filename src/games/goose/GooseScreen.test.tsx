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
      <GooseScreen
        ownerId={anna.id}
        boxStyle="tin"
        initial={initial}
        party={null}
        onCelebrate={vi.fn()}
        onLeave={onLeave}
        random={random}
      />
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

async function tapCard() {
  time += 1000;
  await fireEvent.click(card()!);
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
const boardMarks = () => document.querySelectorAll('.board-pawn .resting-mark');
const card = () => document.querySelector<HTMLElement>('.special-sheet');
const movingPawn = () => document.querySelector<HTMLElement>('.board-pawn[data-moving]');
const count = (sounds: string[], sound: string) => sounds.filter((id) => id === sound).length;

async function finishTurn() {
  const before = announcement();
  for (let ticks = 0; ticks < 400 && announcement() === before; ticks += 1) await wait(TICK_MS);
}

const advance = (milliseconds: number) => act(() => {
  vi.advanceTimersByTime(milliseconds);
});

describe('GooseScreen', () => {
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

  it('saves the turn before the first step, then walks and ends the turn', async () => {
    const { played } = renderGame(againstGuest, 1);

    await tap(TEXT.rollDie);

    expect(saved()).toMatchObject({ positions: [2, 1], turn: 1 });
    expect(pawnCells()).toEqual([1, 1]);
    expect(die().getAttribute('data-face')).toBe('1');
    expect(isDieUsable()).toBe(false);
    await wait(500);
    expect(pawnCells()).toEqual([2, 1]);
    await wait(700);
    expect(isDieUsable()).toBe(false);
    await wait(50);
    expect(announcement()).toBe(`${TEXT.turnResult('Anna', 1, 2)} ${TEXT.nextPlayer(TEXT.guest)}`);
    expect(isDieUsable()).toBe(true);
    expect(played()).toEqual(['die', 'step']);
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

  it('shows the goose at each goose it stops on and walks on', async () => {
    const { played } = renderGame(againstGuest, 4);

    await tap(TEXT.rollDie);
    await wait(1500);

    expect(pawnCells()).toEqual([5, 1]);
    expect(card()!.textContent).toBe('Un’oca!Avanti ancora di 4.');
    expect(movingPawn()!.getAttribute('data-cell')).toBe('5');
    await wait(1150);
    expect(card()).toBeTruthy();
    await wait(50);
    expect(card()).toBeNull();
    await wait(750);
    expect(pawnCells()).toEqual([9, 1]);
    await wait(250);
    expect(card()).toBeTruthy();
    await wait(1200);
    await wait(1000);
    expect(pawnCells()).toEqual([13, 1]);
    expect(card()).toBeNull();
    await finishTurn();

    const walk = ['step', 'step', 'step', 'step'];
    const goose = 'Un’oca! Avanti ancora di 4.';
    expect(played()).toEqual(['die', ...walk, 'pop', ...walk, 'pop', ...walk]);
    expect(announcement()).toBe(
      `Anna fa 4 e arriva alla casella 5. ${goose} Arriva alla casella 9. ${goose} Arriva alla casella 13. Ora gioca Ospite.`,
    );
  });

  it('shows the bridge, then jumps straight to its end', async () => {
    renderGame(againstGuest, 5);

    await tap(TEXT.rollDie);
    await wait(1750);
    expect(pawnCells()).toEqual([6, 1]);
    expect(card()!.textContent).toBe('Il ponte!Vai alla casella 12.');
    await wait(2000);

    expect(card()).toBeNull();
    expect(pawnCells()).toEqual([12, 1]);
    expect(movingPawn()!.style.transitionDuration).toBe('700ms');
    await wait(700);
    expect(movingPawn()).toBeNull();
    await finishTurn();
    expect(announcement()).toBe(
      'Anna fa 5 e arriva alla casella 6. Il ponte! Vai alla casella 12. Ora gioca Ospite.',
    );
  });

  it('hides the mark of the mover until its turn ends, and keeps that of a seat already resting', async () => {
    renderGame({ ...beforeTheBarn, resting: [false, true] }, 3);

    await tap(TEXT.rollDie);
    await wait(1250);

    expect(saved()).toMatchObject({ positions: [11, 1], resting: [true, true], turn: 1 });
    expect(card()).toBeTruthy();
    expect(turnRowMarks()).toHaveLength(1);
    expect(boardMarks()).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Anna' })).toBeTruthy();
    await finishTurn();
    expect(turnRowMarks()).toHaveLength(2);
    expect(boardMarks()).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'Anna riposa' })).toBeTruthy();
  });

  it('closes the picture of the barn after two seconds', async () => {
    renderGame(beforeTheBarn, 3);
    await tap(TEXT.rollDie);
    await wait(1250);

    await advance(1999);
    expect(card()).toBeTruthy();
    await advance(1);

    expect(card()).toBeNull();
  });

  it('closes the picture on a tap and goes on with the game', async () => {
    renderGame(beforeTheBarn, 3);
    await tap(TEXT.rollDie);
    await wait(1250);

    await tapCard();

    expect(card()).toBeNull();
    await wait(500);
    expect(announcement()).toBe(
      `Anna fa 3 e arriva alla casella 11. Che bel fieno! Riposa un turno. ${TEXT.nextPlayer(TEXT.guest)}`,
    );
    expect(isDieUsable()).toBe(true);
  });

  it('moves one step on when the picture is tapped twice', async () => {
    const { played } = renderGame(againstGuest, 4);
    await tap(TEXT.rollDie);
    await wait(1500);
    const sheet = card()!;
    time += 1000;

    await act(() => {
      sheet.click();
      sheet.click();
    });

    expect(count(played(), 'step')).toBe(5);
    expect(pawnCells()).toEqual([6, 1]);
  });

  it('moves one step on when the picture is tapped as its time ends', async () => {
    const { played } = renderGame(againstGuest, 4);
    await tap(TEXT.rollDie);
    await wait(2650);
    const sheet = card()!;
    time += 1000;

    await act(() => {
      vi.advanceTimersByTime(50);
      sheet.click();
    });

    expect(count(played(), 'step')).toBe(5);
    expect(pawnCells()).toEqual([6, 1]);
  });

  it('closes only one of two pictures in a row on a double tap, with reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    renderGame(againstGuest, 4);
    await tap(TEXT.rollDie);
    const firstCard = document.querySelector('.special-card');

    await tapCard();
    time += 200;
    await fireEvent.click(card()!);

    expect(pawnCells()).toEqual([9, 1]);
    expect(card()).toBeTruthy();
    expect(document.querySelector('.special-card')).not.toBe(firstCard);
    await wait(1150);
    expect(card()).toBeTruthy();
    await wait(50);
    expect(card()).toBeNull();
    expect(pawnCells()).toEqual([13, 1]);
  });

  it('keeps the picture while the page is hidden, then shows it for its whole time', async () => {
    renderGame(beforeTheBarn, 3);
    await tap(TEXT.rollDie);
    await wait(1250);

    await setVisibility('hidden');
    await wait(6000);
    expect(card()).toBeTruthy();
    await setVisibility('visible');
    await wait(1950);
    expect(card()).toBeTruthy();
    await wait(50);

    expect(card()).toBeNull();
  });

  it('ignores the die while a picture is shown', async () => {
    renderGame(againstGuest, 4, 2);
    await tap(TEXT.rollDie);
    await wait(1500);
    const afterRoll = saved();

    expect(isDieUsable()).toBe(false);
    await tap(TEXT.rollDie);

    expect(saved()).toEqual(afterRoll);
    expect(card()).toBeTruthy();
  });

  it('leaves once during a picture, with no timer left behind', async () => {
    const { onLeave, played } = renderGame(againstGuest, 4);
    await tap(TEXT.rollDie);
    await wait(1500);

    await tap(TEXT.backToBox);
    await tap(TEXT.backToBox);
    const soundsAtLeaving = played();
    await wait(5000);

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(played()).toEqual(soundsAtLeaving);
    cleanup();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('goes straight to the end of each leg with reduced motion, with the same pictures', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { played } = renderGame(againstGuest, 4);

    await tap(TEXT.rollDie);

    expect(pawnCells()).toEqual([5, 1]);
    expect(card()).toBeTruthy();
    await wait(1200);
    expect(pawnCells()).toEqual([9, 1]);
    expect(card()).toBeTruthy();
    await wait(1200);
    expect(pawnCells()).toEqual([13, 1]);
    expect(card()).toBeNull();
    expect(played()).toEqual(['die', 'step', 'pop', 'step', 'pop', 'step']);
    await wait(500);
    expect(isDieUsable()).toBe(true);
  });

  it('passes a resting seat by itself, without the die and without the hint', async () => {
    renderGame(annaResting, 4);

    expect(isDieUsable()).toBe(false);
    expect(announcement()).toBe(TEXT.restsTurn('Anna'));
    await tap(TEXT.rollDie);
    expect(saved()).toEqual(annaResting);
    await wait(1100);
    expect(saved()).toEqual(annaResting);
    await wait(100);

    expect(saved()).toMatchObject({ positions: [11, 1], resting: [false, false], turn: 1 });
    expect(announcement()).toBe(TEXT.nextPlayer(TEXT.guest));
    expect(turnRowMarks()).toHaveLength(0);
    expect(isDieUsable()).toBe(true);
  });

  it('passes two resting seats one after the other', async () => {
    renderGame({ ...annaResting, resting: [true, true] });

    expect(announcement()).toBe(TEXT.restsTurn('Anna'));
    await wait(1200);
    expect(saved()).toMatchObject({ resting: [false, true], turn: 1 });
    expect(announcement()).toBe(TEXT.restsTurn(TEXT.guest));
    await wait(1200);

    expect(saved()).toMatchObject({ resting: [false, false], turn: 0 });
    expect(announcement()).toBe(TEXT.nextPlayer('Anna'));
    expect(isDieUsable()).toBe(true);
  });

  it('skips one turn only when the game is closed and opened again', async () => {
    renderGame(beforeTheBarn, 3);
    await tap(TEXT.rollDie);
    await finishTurn();
    await tap(TEXT.rollDie);
    await finishTurn();
    expect(announcement()).toBe(`${TEXT.turnResult(TEXT.guest, 1, 2)} ${TEXT.restsTurn('Anna')}`);
    cleanup();

    renderGame(saved()!);
    expect(announcement()).toBe(TEXT.restsTurn('Anna'));
    await wait(1200);
    expect(saved()).toMatchObject({ positions: [11, 2], resting: [false, false], turn: 1 });
    expect(announcement()).toBe(TEXT.nextPlayer(TEXT.guest));
    cleanup();

    renderGame(saved()!, 1);
    await wait(5000);
    expect(saved()).toMatchObject({ resting: [false, false], turn: 1 });
    await tap(TEXT.rollDie);
    await finishTurn();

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

    expect(announcement()).toBe(TEXT.nextPlayer(TEXT.guest));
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

  it('walks to the last cell when the roll passes it, gives the stars once and starts again', async () => {
    const { played } = renderGame({ ...againstGuest, positions: [18, 1] }, 6);

    await tap(TEXT.rollDie);
    expect(saved()).toBeNull();
    expect(storedProfile().stars).toBe(1);
    await wait(1000);
    expect(pawnCells()).toEqual([21, 1]);
    await finishTurn();

    const result = `${TEXT.congratulations(['Anna'])} ${TEXT.starsWon(1)}`;
    expect(announcement()).toBe(`${TEXT.turnResult('Anna', 6, 21)} ${result}`);
    expect(played()).toEqual(['die', 'step', 'step', 'step', 'applause']);
    expect(screen.getByRole('heading', { name: TEXT.congratulations(['Anna']) })).toBeTruthy();

    await tap(TEXT.playAgain);

    expect(saved()).toEqual(againstGuest);
    expect(storedProfile().stars).toBe(1);
    expect(pawnCells()).toEqual([1, 1]);
  });

  it('takes a saved seat on the last cell with no winner to the end', async () => {
    renderGame({ ...againstGuest, positions: [21, 1] }, 2);

    await tap(TEXT.rollDie);
    await finishTurn();

    expect(saved()).toBeNull();
    expect(announcement()).toBe(
      `${TEXT.turnResult('Anna', 2, 21)} ${TEXT.congratulations(['Anna'])} ${TEXT.starsWon(1)}`,
    );
  });
});
