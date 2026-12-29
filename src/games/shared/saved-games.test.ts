import { screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../../content/text.it';
import { emptyAppData, type MemoryState, type Profile } from '../../data/model';
import { createStore } from '../../data/store';
import { DATA_KEY } from '../../data/storage';
import { createTapper, makeProfiles, renderApp, saveData, seatPlayer } from '../../test/render-app';
import { createSnakes } from '../snakes/rules';
import { saveGame, saveRematch, saveTurn } from './saved-games';
import { buildSeats } from './seats';

const [anna, bruno] = makeProfiles('Anna', 'Bruno');
const oldGame = createSnakes('large', buildSeats('snakes', anna, []));
const annaWithGame: Profile = { ...anna, savedGames: { snakes: oldGame, goose: null, memory: null } };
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
      seats: buildSeats('memory', anna, []),
      cards: ['cat', 'cat', 'cow', 'cow', 'fish', 'fish'],
      matchedBy: [null, null, null, null, null, null],
      faceUp: [],
      turn: 0,
    };
    const newGame = createSnakes('small', oldGame.seats);

    const withBoth = saveGame(saveGame(data, anna.id, 'snakes', oldGame), anna.id, 'memory', memory);
    const changed = saveGame(withBoth, anna.id, 'snakes', newGame);

    expect(changed.profiles[0].savedGames).toEqual({ snakes: newGame, goose: null, memory });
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

describe('guarded writes of a saved game', () => {
  const nextTurn = { ...oldGame, positions: [5, 1], turn: 1 };
  const otherGame = createSnakes('small', oldGame.seats);

  function storeHolding(savedGame: typeof oldGame | null) {
    saveData({ profiles: [{ ...anna, savedGames: { snakes: savedGame, goose: null, memory: null } }, bruno] });
    return createStore(localStorage);
  }

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('writes a turn over the state being played, compared by value', () => {
    const store = storeHolding(oldGame);
    const { winner, turn, positions, seats, size } = oldGame;

    expect(saveTurn(store, anna.id, 'snakes', { winner, turn, positions, seats, size }, nextTurn)).toBeNull();
    expect(readSavedSnakes(0)).toEqual(nextTurn);
  });

  it('removes the saved game and gives its stars with the last turn, in one write', () => {
    const store = storeHolding(oldGame);
    const write = vi.spyOn(Storage.prototype, 'setItem');

    expect(saveTurn(store, anna.id, 'snakes', oldGame, { ...nextTurn, winner: 0 })).toBeNull();

    expect(write).toHaveBeenCalledTimes(1);
    expect(readSavedSnakes(0)).toBeNull();
    expect(store.get().profiles.map((profile) => profile.stars)).toEqual([4, 0]);
  });

  it('gives no stars twice to a tab still showing the game before its last turn', () => {
    const store = storeHolding(oldGame);
    const oldTab = createStore(localStorage);
    const lastTurn = { ...nextTurn, winner: 0 };
    saveTurn(store, anna.id, 'snakes', oldGame, lastTurn);

    expect(saveTurn(oldTab, anna.id, 'snakes', oldGame, lastTurn)).toEqual({ saved: null });

    expect(oldTab.get().profiles[0].stars).toBe(4);
  });

  it.each([
    ['another game', otherGame],
    ['no game', null],
  ])('refuses a turn over %s and gives back what is saved', (_, saved) => {
    const store = storeHolding(saved);

    expect(saveTurn(store, anna.id, 'snakes', oldGame, nextTurn)).toEqual({ saved });
    expect(readSavedSnakes(0)).toEqual(saved);
  });

  it('refuses a turn of an owner who is gone', () => {
    const store = storeHolding(oldGame);

    expect(saveTurn(store, 'nobody', 'snakes', oldGame, nextTurn)).toEqual({ saved: null });
    expect(readSavedSnakes(0)).toEqual(oldGame);
  });

  it.each([
    ['no saved game', null],
    ['the finished game still saved', oldGame],
  ])('starts a rematch over %s', (_, saved) => {
    const store = storeHolding(saved);

    expect(saveRematch(store, anna.id, 'snakes', oldGame, otherGame)).toBeNull();
    expect(readSavedSnakes(0)).toEqual(otherGame);
  });

  it('does not start a rematch over another game', () => {
    const store = storeHolding(nextTurn);

    expect(saveRematch(store, anna.id, 'snakes', oldGame, otherGame)).toEqual({ saved: nextTurn });
    expect(readSavedSnakes(0)).toEqual(nextTurn);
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
    await seatPlayer(tap, TEXT.guest);
    expect(readSavedSnakes(0)).toEqual(oldGame);

    await tap(TEXT.startGame);
    expect(readSavedSnakes(0)).toMatchObject({
      size: 'small',
      positions: [1, 1, 1],
      seats: [{}, { kind: 'bot' }, { kind: 'guest' }],
    });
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
