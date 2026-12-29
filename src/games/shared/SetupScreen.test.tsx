import { fireEvent, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../../content/text.it';
import type { GameId, Profile, Seat } from '../../data/model';
import { createTapper, makeProfiles, renderWithStore, seatPlayer } from '../../test/render-app';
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

const table = () => screen.getByRole('list', { name: TEXT.playersQuestion });
const seatedNames = () => [...table().querySelectorAll('.seat-name')].map((name) => name.textContent);
const seatedAnimals = () => [...table().querySelectorAll('.seat-pawn > .artwork')].map((animal) => animal.outerHTML);
const removerName = (name: string) => `${TEXT.removeSeat} ${name}`;
const guestRemover = (number: number) => removerName(`${TEXT.guest} ${number}`);
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const freeSeats = () => screen.queryAllByRole<HTMLButtonElement>('button', { name: TEXT.addPlayer });
const chooser = () => screen.queryByRole('dialog', { name: TEXT.seatQuestion });
const offered = () =>
  within(chooser()!)
    .getAllByRole('button')
    .map((choice) => choice.getAttribute('aria-label'))
    .filter((name) => name !== TEXT.close);

describe('SetupScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('seats the owner with the robot and two free seats, with the small board chosen', () => {
    renderGrownUp();

    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    expect(freeSeats()).toHaveLength(2);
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

  it('never lets the owner or a lone robot be removed', () => {
    renderSetup();

    expect(screen.queryByRole('button', { name: removerName('Anna') })).toBeNull();
    expect(screen.queryByRole('button', { name: removerName(TEXT.robot) })).toBeNull();
  });

  it('keeps the robot when a sibling joins, and leaves it out once removed', async () => {
    const { tap } = renderSetup('Bruno', 'Carla');

    await seatPlayer(tap, 'Bruno');
    expect(seatedNames()).toEqual(['Anna', TEXT.robot, 'Bruno']);

    await tap(removerName(TEXT.robot));
    await seatPlayer(tap, 'Carla');

    expect(seatedNames()).toEqual(['Anna', 'Bruno', 'Carla']);
  });

  it('brings a removed robot back when the owner is alone again, or with a tap', async () => {
    const { tap } = renderSetup('Bruno');
    await seatPlayer(tap, 'Bruno');
    await tap(removerName(TEXT.robot));

    await seatPlayer(tap, TEXT.robot);
    expect(seatedNames()).toEqual(['Anna', 'Bruno', TEXT.robot]);

    await tap(removerName(TEXT.robot));
    await tap(removerName('Bruno'));
    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
  });

  it('offers only who is not seated', async () => {
    const { tap } = renderSetup('Bruno', 'Carla');
    await tap(freeSeats()[0]);
    expect(offered()).toEqual(['Bruno', 'Carla', TEXT.guest]);
    await tap('Bruno');

    await tap(removerName(TEXT.robot));
    await tap(freeSeats()[0]);

    expect(offered()).toEqual(['Carla', TEXT.guest, TEXT.robot]);
  });

  it('never offers a robot at memory', async () => {
    const { tap } = renderFamily(makeProfiles('Anna'), 'memory');

    await tap(freeSeats()[0]);

    expect(offered()).toEqual([TEXT.guest]);
  });

  it.each([
    { way: 'the close button', shut: () => fireEvent.click(button(TEXT.close)) },
    { way: 'a tap on the shade', shut: () => fireEvent.click(chooser()!.parentElement!) },
    { way: 'Escape', shut: () => fireEvent.keyDown(chooser()!, { key: 'Escape' }) },
    {
      way: 'Escape after the focus is lost',
      shut: () => {
        chooser()!.blur();
        expect(document.activeElement).toBe(document.body);
        return fireEvent.keyDown(document.body, { key: 'Escape' });
      },
    },
  ])('shuts the chooser with $way without changes', async ({ shut }) => {
    const { tap } = renderSetup('Bruno');
    await tap(freeSeats()[0]);
    vi.spyOn(performance, 'now').mockImplementation(() => 1_000_000);

    await shut();

    expect(chooser()).toBeNull();
    expect(seatedNames()).toEqual(['Anna', TEXT.robot]);
    expect(document.activeElement).toBe(freeSeats()[0]);
  });

  it('takes the focus into the chooser, and keeps the rest of the screen out of reach', async () => {
    const { tap } = renderSetup();
    const isRestInert = () =>
      [...document.querySelectorAll('.screen-header, .setup-body')].map((part) => part.hasAttribute('inert'));

    await tap(freeSeats()[0]);

    expect(document.activeElement).toBe(chooser());
    expect(isRestInert()).toEqual([true, true]);
    await tap(TEXT.close);
    expect(isRestInert()).toEqual([false, false]);
  });

  it('keeps title, choices and play inside the box of the owner, with the chooser over the whole screen', async () => {
    const [anna] = makeProfiles('Anna');
    const { tap } = renderFamily([{ ...anna, boxStyle: 'print' }]);
    const box = document.querySelector<HTMLElement>('.box')!;

    await tap(freeSeats()[0]);

    expect(box.dataset.boxStyle).toBe('print');
    expect(box.querySelectorAll('.screen-title, .seat-table, .size-choice, .play-button')).toHaveLength(4);
    expect(box.querySelectorAll('.screen-header button')).toHaveLength(2);
    expect(box.contains(chooser())).toBe(false);
  });

  it.each([
    { game: 'snakes', pawns: 1 },
    { game: 'memory', pawns: 0 },
  ] as const)('shows $pawns pawn on a sibling choice at $game', async ({ game, pawns }) => {
    const { tap } = renderFamily(makeProfiles('Anna', 'Bruno'), game);

    await tap(freeSeats()[0]);

    expect(button('Bruno').querySelectorAll('.chooser-pawn')).toHaveLength(pawns);
  });

  it('ignores the second tap of a double tap on a free seat and on a choice', async () => {
    const { tap } = renderSetup('Bruno');

    await tap(freeSeats()[0]);
    await fireEvent.click(button('Bruno'));
    expect(chooser()).not.toBeNull();

    await tap('Bruno');
    await fireEvent.click(freeSeats()[0]);
    expect(chooser()).toBeNull();
  });

  it('moves the focus to the first free seat after a choice or removal, or to play when all are taken', async () => {
    const { tap } = renderSetup();

    await seatPlayer(tap, TEXT.guest);
    expect(document.activeElement).toBe(freeSeats()[0]);
    await seatPlayer(tap, TEXT.guest);
    expect(document.activeElement).toBe(button(TEXT.startGame));

    await tap(guestRemover(1));
    expect(document.activeElement).toBe(freeSeats()[0]);
  });

  it.each([
    { tapped: 1, staying: 2 },
    { tapped: 2, staying: 1 },
  ])('removes the animal of guest $tapped and keeps the other one', async ({ tapped, staying }) => {
    const { tap, onStart } = renderSetup();
    await seatPlayer(tap, TEXT.guest);
    await seatPlayer(tap, TEXT.guest);
    const animals = seatedAnimals();
    expect(new Set(animals).size).toBe(4);

    await tap(guestRemover(tapped));

    expect(seatedAnimals()).toEqual([animals[0], animals[1], animals[1 + staying]]);
    await tap(TEXT.startGame);
    const stayingSeat = [
      { avatar: 'dragon', pawn: 'wood-car' },
      { avatar: 'rabbit', pawn: 'wood-hen' },
    ][staying - 1];
    expect(onStart.mock.calls[0][0]).toMatchObject([{ avatar: 'cat' }, { kind: 'bot' }, stayingSeat]);
  });

  it('moves only the guest whose animal a sibling brings, and keeps the new animal after a removal', async () => {
    const [owner, bruno] = makeProfiles('Anna', 'Bruno');
    const { tap, onStart } = renderFamily([owner, { ...bruno, avatar: 'cow', pawn: 'wood-cow' }]);
    await seatPlayer(tap, TEXT.guest);
    await tap(removerName(TEXT.robot));
    await seatPlayer(tap, TEXT.guest);
    const [, keptAnimal, movedAnimal] = seatedAnimals();

    await seatPlayer(tap, 'Bruno');
    expect(new Set(seatedAnimals()).size).toBe(4);
    expect(seatedAnimals()[1]).toBe(keptAnimal);
    expect(seatedAnimals()[2]).not.toBe(movedAnimal);

    await tap(guestRemover(1));
    await tap(TEXT.startGame);

    const seats: Seat[] = onStart.mock.calls[0][0];
    expect(seats.map((seat) => seat.avatar)).toEqual(['cat', 'rabbit', 'cow']);
    expect(seats.map((seat) => seat.pawn)).toEqual(['wood-cat', 'wood-hen', 'wood-cow']);
  });

  it('has no free seat left with four players', async () => {
    const { tap } = renderSetup('Bruno', 'Carla');

    await seatPlayer(tap, 'Carla');
    await seatPlayer(tap, 'Bruno');

    expect(seatedNames()).toEqual(['Anna', TEXT.robot, 'Carla', 'Bruno']);
    expect(freeSeats()).toEqual([]);
  });

  it('locks the sizes the owner has not reached, and shows the level that opens each', async () => {
    const [owner, bruno] = makeProfiles('Anna', 'Bruno');
    const { tap, onStart } = renderFamily([owner, { ...bruno, stars: 100 }], 'goose');
    const locked = [TEXT.boardSizes.medium, TEXT.boardSizes.large].map(TEXT.lockedSize);
    await seatPlayer(tap, 'Bruno');

    for (const name of locked) await tap(name);

    expect(locked.map((name) => button(name).getAttribute('aria-disabled'))).toEqual(['true', 'true']);
    expect(locked.map((name) => button(name).disabled)).toEqual([false, false]);
    expect(locked.map((name) => button(name).querySelector('.size-lock'))).not.toContain(null);
    expect([...document.querySelectorAll('.size-name')].map((name) => name.textContent)).toEqual([
      TEXT.boardSizes.small,
      `${TEXT.level}5`,
      `${TEXT.level}10`,
    ]);
    expect(button(TEXT.boardSizes.small).getAttribute('aria-pressed')).toBe('true');
    await tap(TEXT.startGame);
    expect(onStart.mock.calls[0][1]).toBe('small');
  });

  it('starts with the seats and the chosen board', async () => {
    const [anna, bruno] = makeProfiles('Anna', 'Bruno');
    const { tap, onStart } = renderFamily([{ ...anna, stars: 20 }, bruno]);
    await seatPlayer(tap, 'Bruno');
    await tap(TEXT.boardSizes.medium);

    await tap(TEXT.startGame);

    const profileSeat = expect.objectContaining({ kind: 'profile' });
    const botSeat = expect.objectContaining({ kind: 'bot' });
    expect(onStart).toHaveBeenCalledWith([profileSeat, botSeat, profileSeat], 'medium');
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

    for (const target of [freeSeats()[0], button(TEXT.boardSizes.large), button(TEXT.startGame), button(TEXT.back)]) {
      await fireEvent.click(target);
    }

    expect(chooser()).toBeNull();
    expect(button(TEXT.boardSizes.small).getAttribute('aria-pressed')).toBe('true');
    expect(onStart).not.toHaveBeenCalled();
    expect(onBack).not.toHaveBeenCalled();
  });
});
