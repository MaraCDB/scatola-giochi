import { describe, expect, it } from 'vitest';
import { emptyAppData, type AppData, type GameSize, type MemoryState, type Seat, type SnakesState } from '../data/model';
import { makeProfiles } from '../test/render-app';
import { finishGame } from './finish-game';

const [anna, bruno, carla] = makeProfiles('Anna', 'Bruno', 'Carla');
const annaSeat: Seat = { kind: 'profile', profileId: anna.id, avatar: 'cat', pawn: 'silver-cat' };
const brunoSeat: Seat = { kind: 'profile', profileId: bruno.id, avatar: 'cow', pawn: 'silver-cow' };
const guestSeat: Seat = { kind: 'guest', avatar: 'dragon', pawn: 'silver-dragon' };
const botSeat: Seat = { kind: 'bot', avatar: 'rabbit', pawn: 'silver-rabbit' };

function snakesWon(seats: Seat[], winner: number | null = 0): SnakesState {
  return { size: 'large', seats, positions: seats.map(() => 1), turn: 0, winner };
}

function withSaved(savedGames: Partial<AppData['profiles'][number]['savedGames']>): AppData {
  const owner = { ...anna, savedGames: { snakes: null, goose: null, memory: null, ...savedGames } };
  return { ...emptyAppData(), profiles: [owner, bruno, carla] };
}

const starsOf = (data: AppData) => data.profiles.map((profile) => profile.stars);

describe('finishGame', () => {
  it('gives the same stars to winners and losers', () => {
    const finished = finishGame(withSaved({ snakes: snakesWon([annaSeat, brunoSeat], 1) }), anna.id, 'snakes');

    expect(starsOf(finished)).toEqual([4, 4, 0]);
    expect(finished.profiles[0].savedGames.snakes).toBeNull();
  });

  it('gives no stars to guests and bots', () => {
    const data = withSaved({ snakes: snakesWon([annaSeat, guestSeat, botSeat], 2) });

    expect(starsOf(finishGame(data, anna.id, 'snakes'))).toEqual([4, 0, 0]);
  });

  it('gives the stars once when called twice', () => {
    const once = finishGame(withSaved({ snakes: snakesWon([annaSeat, brunoSeat]) }), anna.id, 'snakes');

    expect(finishGame(once, anna.id, 'snakes')).toBe(once);
  });

  it('gives nothing for an unfinished game', () => {
    const memory: MemoryState = {
      size: 'small',
      seats: [annaSeat],
      cards: ['cat', 'cat', 'cow', 'cow', 'fish', 'fish'],
      matchedBy: [0, 0, 0, 0, null, null],
      faceUp: [],
      turn: 0,
    };
    const data = withSaved({ snakes: snakesWon([annaSeat, botSeat], null), memory });

    expect(finishGame(data, anna.id, 'snakes')).toBe(data);
    expect(finishGame(data, anna.id, 'memory')).toBe(data);
  });

  it('gives the stars of a memory game with every pair found', () => {
    const memory: MemoryState = {
      size: 'medium',
      seats: [annaSeat, brunoSeat],
      cards: ['cat', 'cat'],
      matchedBy: [1, 1],
      faceUp: [],
      turn: 1,
    };

    expect(starsOf(finishGame(withSaved({ memory }), anna.id, 'memory'))).toEqual([2, 2, 0]);
  });

  it.each<[GameSize, number]>([
    ['small', 1],
    ['medium', 2],
    ['large', 3],
  ])('gives the stars of a won %s goose game once', (size, stars) => {
    const goose = { ...snakesWon([annaSeat, brunoSeat, botSeat], 2), size, resting: [false, false, false] };
    const once = finishGame(withSaved({ goose }), anna.id, 'goose');

    expect(starsOf(once)).toEqual([stars, stars, 0]);
    expect(once.profiles[0].savedGames.goose).toBeNull();
    expect(finishGame(once, anna.id, 'goose')).toBe(once);
  });

  it('skips a profile that was deleted', () => {
    const goneSeat: Seat = { kind: 'profile', profileId: 'gone', avatar: 'cow', pawn: 'silver-cow' };
    const finished = finishGame(withSaved({ snakes: snakesWon([annaSeat, goneSeat]) }), anna.id, 'snakes');

    expect(starsOf(finished)).toEqual([4, 0, 0]);
    expect(finished.profiles).toHaveLength(3);
  });
});
