import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../../content/text.it';
import type { GameId, Profile, Seat } from '../../data/model';
import { createTapper, makeProfiles, renderWithStore } from '../../test/render-app';
import { SetupScreen } from './SetupScreen';

function renderSetup(...siblingNames: string[]) {
  return renderFamily(makeProfiles('Anna', ...siblingNames));
}

function renderGrownUp() {
  const [anna] = makeProfiles('Anna');
  return renderFamily([{ ...anna, stars: 100 }]);
}

function renderFamily([owner, ...siblings]: Profile[], game: GameId = 'snakes') {
  const onStart = vi.fn();
  const onBack = vi.fn();
  const tap = createTapper();
  renderWithStore(<SetupScreen game={game} owner={owner} siblings={siblings} onStart={onStart} onBack={onBack} />);
  return { tap, onStart, onBack };
}

const seatedNames = () =>
  [...screen.getByRole('list', { name: TEXT.seatTable }).querySelectorAll('[aria-label]')].map((seat) =>
    seat.getAttribute('aria-label'),
  );
const seatedAnimals = () =>
  [...screen.getByRole('list', { name: TEXT.seatTable }).querySelectorAll('.seat-pawn > .artwork')].map(
    (animal) => animal.outerHTML,
  );
const guestRemover = (number: number) => `${TEXT.removeSeat} ${TEXT.guest} ${number}`;
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

describe('SetupScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('seats the owner with the robot, with the small board chosen', () => {
    renderGrownUp();

    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    expect(button(TEXT.robot).getAttribute('aria-pressed')).toBe('true');
    expect(button(TEXT.boardSizes.small).getAttribute('aria-pressed')).toBe('true');
    expect(button(TEXT.boardSizes.large).getAttribute('aria-pressed')).toBe('false');
  });

  it('seats pawns for the goose, with the robot, and locks the longer boards at the first level', () => {
    renderFamily(makeProfiles('Anna'), 'goose');
    const locked = [TEXT.boardSizes.medium, TEXT.boardSizes.large].map(TEXT.lockedSize);
    const boardRatio = button(TEXT.boardSizes.small).querySelector<HTMLElement>('.path-board')!.style;

    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    expect(seatedAnimals()).toHaveLength(2);
    expect(seatedAnimals().every((animal) => animal.includes('data-kind="pawn"'))).toBe(true);
    expect(locked.map((name) => button(name).getAttribute('aria-disabled'))).toEqual(['true', 'true']);
    expect(Number(boardRatio.getPropertyValue('--board-ratio'))).toBeCloseTo(882 / 1152);
  });

  it('keeps the robot, and makes it hop, on a tap while the owner is alone', async () => {
    const { tap } = renderSetup();

    await tap(TEXT.robot);

    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    expect(button(TEXT.robot).querySelector('[data-hopping]')).not.toBeNull();
  });

  it('sends the robot away when somebody joins and brings it back with a tap', async () => {
    const { tap } = renderSetup('Bruno');

    await tap('Bruno');
    expect(seatedNames()).toEqual(['Anna', 'Bruno']);

    await tap(TEXT.robot);
    expect(seatedNames()).toEqual(['Anna', 'Bruno', TEXT.robot]);

    await tap(TEXT.robot);
    expect(seatedNames()).toEqual(['Anna', 'Bruno']);
  });

  it('forgets a robot brought back once the owner is alone again', async () => {
    const { tap } = renderSetup('Bruno');
    await tap('Bruno');
    await tap(TEXT.robot);

    await tap('Bruno');
    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    await tap('Bruno');

    expect(seatedNames()).toEqual(['Anna', 'Bruno']);
  });

  it('adds guests and removes one from its seat', async () => {
    const { tap } = renderSetup();

    await tap(TEXT.addGuest);
    await tap(TEXT.addGuest);
    const removers = [1, 2].map((number) => `${TEXT.removeSeat} ${TEXT.guest} ${number}`);
    expect(seatedNames()).toEqual(['Anna', ...removers]);

    await tap(`${TEXT.removeSeat} ${TEXT.guest} 1`);
    expect(seatedNames()).toEqual(['Anna', `${TEXT.removeSeat} ${TEXT.guest}`]);
  });

  it.each([
    { tapped: 1, staying: 2 },
    { tapped: 2, staying: 1 },
  ])('removes the animal of guest $tapped and keeps the other one', async ({ tapped, staying }) => {
    const { tap, onStart } = renderSetup();
    await tap(TEXT.addGuest);
    await tap(TEXT.addGuest);
    const animals = seatedAnimals();
    expect(new Set(animals).size).toBe(3);

    await tap(guestRemover(tapped));

    expect(seatedAnimals()).toEqual([animals[0], animals[staying]]);
    await tap(TEXT.startGame);
    const stayingSeat = [
      { avatar: 'cow', pawn: 'wood-cow' },
      { avatar: 'dragon', pawn: 'wood-car' },
    ][staying - 1];
    expect(onStart.mock.calls[0][0]).toMatchObject([{ avatar: 'cat', pawn: 'wood-cat' }, stayingSeat]);
  });

  it('moves only the guest whose animal a sibling brings, and keeps the new animal after a removal', async () => {
    const [owner, bruno] = makeProfiles('Anna', 'Bruno');
    const { tap, onStart } = renderFamily([owner, { ...bruno, avatar: 'cow', pawn: 'wood-cow' }]);
    await tap(TEXT.addGuest);
    await tap(TEXT.addGuest);
    const [, , secondGuest] = seatedAnimals();

    await tap('Bruno');
    const afterJoin = seatedAnimals();
    expect(new Set(afterJoin).size).toBe(4);
    expect(afterJoin[3]).toBe(secondGuest);

    await tap(guestRemover(2));
    await tap(TEXT.startGame);

    expect(onStart.mock.calls[0][0].map((seat: Seat) => seat.avatar)).toEqual(['cat', 'cow', 'rabbit']);
    expect(onStart.mock.calls[0][0].map((seat: Seat) => seat.pawn)).toEqual(['wood-cat', 'wood-cow', 'wood-hen']);
  });

  it('disables only what would add a fifth player', async () => {
    const { tap } = renderSetup('Bruno', 'Carla', 'Dario', 'Elena', 'Fabio');

    await tap('Carla');
    await tap('Bruno');
    await tap(TEXT.addGuest);

    expect(seatedNames()).toEqual(['Anna', 'Carla', 'Bruno', `${TEXT.removeSeat} ${TEXT.guest}`]);
    expect(['Dario', TEXT.robot].map((name) => button(name).disabled)).toEqual([true, true]);
    expect(button(TEXT.addGuest).getAttribute('aria-disabled')).toBe('true');
    expect(button('Carla').disabled).toBe(false);
  });

  it('keeps the focus on the guest button when it takes the fourth seat, and ignores further taps', async () => {
    const { tap } = renderSetup();
    button(TEXT.addGuest).focus();

    for (let taps = 0; taps < 4; taps++) await tap(TEXT.addGuest);

    expect(seatedNames()).toHaveLength(4);
    expect(button(TEXT.addGuest).disabled).toBe(false);
    expect(button(TEXT.addGuest).getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(button(TEXT.addGuest));
  });

  it('moves the focus to the guest button when the last guest leaves the table', async () => {
    const { tap } = renderSetup();
    await tap(TEXT.addGuest);
    const remover = `${TEXT.removeSeat} ${TEXT.guest}`;
    button(remover).focus();

    await tap(remover);

    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    expect(document.activeElement).toBe(button(TEXT.addGuest));
  });

  it('locks the sizes the owner has not reached', async () => {
    const [owner, bruno] = makeProfiles('Anna', 'Bruno');
    const { tap, onStart } = renderFamily([owner, { ...bruno, stars: 100 }]);
    const locked = [TEXT.boardSizes.medium, TEXT.boardSizes.large].map(TEXT.lockedSize);
    await tap('Bruno');

    for (const name of locked) await tap(name);

    expect(locked.map((name) => button(name).getAttribute('aria-disabled'))).toEqual(['true', 'true']);
    expect(locked.map((name) => button(name).disabled)).toEqual([false, false]);
    expect(locked.map((name) => button(name).querySelector('.size-lock'))).not.toContain(null);
    expect(button(TEXT.boardSizes.small).getAttribute('aria-pressed')).toBe('true');
    await tap(TEXT.startGame);
    expect(onStart.mock.calls[0][1]).toBe('small');
  });

  it('starts with the seats and the chosen board', async () => {
    const [anna, bruno] = makeProfiles('Anna', 'Bruno');
    const { tap, onStart } = renderFamily([{ ...anna, stars: 20 }, bruno]);
    await tap('Bruno');
    await tap(TEXT.boardSizes.medium);

    await tap(TEXT.startGame);

    const profileSeat = expect.objectContaining({ kind: 'profile' });
    expect(onStart).toHaveBeenCalledWith([profileSeat, profileSeat], 'medium');
  });

  it('starts once when start is pressed twice', async () => {
    const { tap, onStart } = renderSetup();

    await tap(TEXT.startGame);
    await fireEvent.click(button(TEXT.startGame));

    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('leaves once on a double tap of back', async () => {
    const { tap, onBack } = renderSetup();

    await tap(TEXT.back);
    await fireEvent.click(button(TEXT.back));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('ignores the taps left over from the previous screen', async () => {
    const { onStart, onBack } = renderGrownUp();

    for (const name of [TEXT.addGuest, TEXT.boardSizes.large, TEXT.startGame, TEXT.back]) await fireEvent.click(button(name));

    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    expect(button(TEXT.boardSizes.small).getAttribute('aria-pressed')).toBe('true');
    expect(onStart).not.toHaveBeenCalled();
    expect(onBack).not.toHaveBeenCalled();
  });
});
