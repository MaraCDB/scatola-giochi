import { cleanup, fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../../content/text.it';
import type { Seat } from '../../data/model';
import { celebrated, makeProfiles, renderWithStore, saveData } from '../../test/render-app';
import { GameOver } from './GameOver';

const profiles = makeProfiles('Anna', 'Luca');
const [anna, luca]: Seat[] = profiles.map(({ id, avatar, pawn }) => ({ kind: 'profile', profileId: id, avatar, pawn }));
const guest: Seat = { kind: 'guest', avatar: 'cow', pawn: 'silver-cow' };
const robot: Seat = { kind: 'bot', avatar: 'rabbit', pawn: 'silver-hen' };
const ignore = () => undefined;

function renderEnd(seats: Seat[], winners: number[], saved = profiles, onCelebrate: () => void = ignore) {
  saveData({ profiles: saved });
  const { container } = renderWithStore(
    <GameOver
      ownerId={saved[0].id}
      seats={seats}
      picture="pawn"
      winners={winners}
      stars={2}
      onReplay={ignore}
      onLeave={ignore}
      onCelebrate={onCelebrate}
    />,
  );
  const places = [...container.querySelectorAll('.final-row > li')];
  return {
    names: places.map((place) => place.querySelector('.final-name')?.textContent),
    crowned: places.map((place) => place.querySelector('.crown-place > .artwork') !== null),
    heading: screen.getByRole('heading', { level: 2 }),
    marks: ['data-long', 'data-crowded'].filter((mark) => container.querySelector('.final-sheet')!.hasAttribute(mark)),
  };
}

describe('end of a game', () => {
  afterEach(() => localStorage.clear());

  it('congratulates the winner, crowns only that player and names everybody', () => {
    const { heading, names, crowned, marks } = renderEnd([anna, luca], [0]);

    expect(heading.textContent).toBe('Congratulazioni, Anna!');
    expect(names).toEqual(['Anna', 'Luca']);
    expect(crowned).toEqual([true, false]);
    expect(marks).toEqual([]);
    expect(document.querySelector('.final-scene > .artwork')!.getAttribute('src')).toContain('farm-end');
    expect(screen.getByText(TEXT.anotherGame)).toBeDefined();
  });

  it.each([
    { result: 'a tie', seats: [anna, luca, guest], winners: [0, 1], text: 'Congratulazioni, Anna e Luca!' },
    { result: 'a guest who wins', seats: [anna, guest], winners: [1], text: 'Congratulazioni, Ospite!' },
    { result: 'a robot that wins', seats: [anna, robot], winners: [1], text: 'Ha vinto il robot!' },
    { result: 'a player alone', seats: [anna], winners: [0], text: 'Congratulazioni, Anna!' },
  ])('tells the result of $result', ({ seats, winners, text }) => {
    const { heading, crowned } = renderEnd(seats, winners);

    expect(heading.textContent).toBe(text);
    expect(crowned).toEqual(seats.map((_, index) => winners.includes(index)));
  });

  const levelFive = { ...celebrated({ ...profiles[0], stars: 12 }), stars: 20 };
  const buttonNames = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'));

  it('offers the party instead of the two buttons', async () => {
    const onCelebrate = vi.fn();
    renderEnd([anna, luca], [0], [levelFive, profiles[1]], onCelebrate);

    expect(buttonNames()).toEqual([TEXT.openParty(5)]);
    expect(screen.queryByText(TEXT.anotherGame)).toBeNull();
    expect(document.querySelector('.end-gift .level-badge')!.textContent).toBe('5');
    expect(document.querySelector('.end-gift .toy-box')!.getAttribute('data-look')).toBe(levelFive.boxStyle);

    await fireEvent.click(screen.getByRole('button', { name: TEXT.openParty(5) }));

    expect(onCelebrate).toHaveBeenCalledTimes(1);
  });

  it('keeps the two buttons when nothing is pending', () => {
    renderEnd([anna, luca], [0], [celebrated(levelFive), profiles[1]]);

    expect(buttonNames()).toEqual([TEXT.playAgain, TEXT.backToBox]);
    expect(screen.getByText(TEXT.anotherGame)).toBeDefined();
  });

  it('does not offer the party of a sibling', () => {
    renderEnd([anna, luca], [1], [profiles[0], { ...profiles[1], stars: 20 }]);

    expect(buttonNames()).toEqual([TEXT.playAgain, TEXT.backToBox]);
  });

  it('marks a tie of two as long and a result with many names as crowded too', () => {
    expect(renderEnd([anna, luca], [0, 1]).marks).toEqual(['data-long']);
    cleanup();

    const { heading, marks } = renderEnd([anna, luca, guest, { ...guest }], [0, 1, 2, 3]);
    expect(heading.textContent).toBe('Congratulazioni, Anna, Luca, Ospite 1 e Ospite 2!');
    expect(marks).toEqual(['data-long', 'data-crowded']);
  });
});
