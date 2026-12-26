import { screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../../content/text.it';
import { emptyAppData, type MemoryState, type Profile } from '../../data/model';
import { DATA_KEY } from '../../data/storage';
import { createTapper, makeProfiles, renderApp, saveData } from '../../test/render-app';
import { createSnakes } from '../snakes/rules';
import { saveGame } from './saved-games';
import { buildSeats } from './seats';

const [anna, bruno] = makeProfiles('Anna', 'Bruno');
const oldGame = createSnakes('large', buildSeats('snakes', anna, [], [], false));
const annaWithGame: Profile = { ...anna, savedGames: { snakes: oldGame, memory: null } };
const data = { ...emptyAppData(), profiles: [anna, bruno] };

const readSavedSnakes = (profileIndex: number) =>
  JSON.parse(localStorage.getItem(DATA_KEY) as string).profiles[profileIndex].savedGames.snakes;

async function openGameOf(profile: Profile) {
  saveData({ profiles: [annaWithGame, bruno] });
  const tap = createTapper();
  renderApp();
  await tap(profile.name);
  await tap(TEXT.snakesName);
  return tap;
}

describe('saveGame', () => {
  it('keeps one saved game per game and owner', () => {
    const memory: MemoryState = {
      size: 'small',
      seats: buildSeats('memory', anna, [], [], false),
      cards: ['cat', 'cat', 'cow', 'cow', 'fish', 'fish'],
      matchedBy: [null, null, null, null, null, null],
      faceUp: [],
      turn: 0,
    };
    const newGame = createSnakes('small', oldGame.seats);

    const withBoth = saveGame(saveGame(data, anna.id, 'snakes', oldGame), anna.id, 'memory', memory);
    const changed = saveGame(withBoth, anna.id, 'snakes', newGame);

    expect(changed.profiles[0].savedGames).toEqual({ snakes: newGame, memory });
    expect(changed.profiles[1]).toBe(bruno);
  });

  it('removes a saved game with null', () => {
    const changed = saveGame(saveGame(data, anna.id, 'snakes', oldGame), anna.id, 'snakes', null);

    expect(changed.profiles[0].savedGames.snakes).toBeNull();
  });

  it('gives back the same data for an unknown owner', () => {
    expect(saveGame(data, 'nobody', 'snakes', oldGame)).toBe(data);
  });
});

describe('a saved game in the app', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  it("does not show a sibling's saved game", async () => {
    await openGameOf(bruno);

    expect(screen.getByRole('button', { name: TEXT.startGame })).toBeDefined();
    expect(screen.queryByRole('button', { name: TEXT.resumeGame })).toBeNull();
    expect(readSavedSnakes(0)).toEqual(oldGame);
  });

  it('keeps the old game until the new one starts', async () => {
    const tap = await openGameOf(annaWithGame);

    await tap(TEXT.newGame);
    await tap(TEXT.addGuest);
    expect(readSavedSnakes(0)).toEqual(oldGame);

    await tap(TEXT.startGame);
    expect(readSavedSnakes(0)).toMatchObject({ size: 'small', positions: [1, 1], seats: [{}, { kind: 'guest' }] });
  });

  it('keeps the old game after Back from the setup of a new one', async () => {
    const tap = await openGameOf(annaWithGame);
    await tap(TEXT.newGame);

    await tap(TEXT.back);
    await vi.waitFor(() => expect(screen.getByRole('button', { name: TEXT.leaveBox })).toBeDefined());
    await tap(TEXT.snakesName);

    expect(screen.getByRole('button', { name: TEXT.resumeGame })).toBeDefined();
    expect(readSavedSnakes(0)).toEqual(oldGame);
  });
});
