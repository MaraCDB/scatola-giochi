import { describe, expect, it } from 'vitest';
import { emptyAppData, GAME_SIZES, type Seat, type SnakesState } from '../../data/model';
import { createProfile } from '../../data/profiles';
import { upgradeAndValidate } from '../../data/validate';
import { createSnakes, playTurn, rollDie, type Random } from './rules';

const seats: Seat[] = [
  { kind: 'guest', avatar: 'cat' },
  { kind: 'bot', avatar: 'cow' },
];

function createGameAt(position: number): SnakesState {
  return { ...createSnakes('small', seats), positions: [position, 1] };
}

function createSequence(seed: number): Random {
  let current = seed;
  return () => {
    current = (current * 48271) % 2147483647;
    return current / 2147483647;
  };
}

function isValidSavedGame(game: SnakesState): boolean {
  const profile = createProfile({ name: 'Sofia', avatar: 'cat', startStyle: 'tin' }, new Date('2026-12-26'));
  const document = { ...emptyAppData(), profiles: [{ ...profile, savedGames: { snakes: game, memory: null } }] };
  return upgradeAndValidate(document).status === 'ok';
}

describe('rollDie', () => {
  it.each([
    [0, 1],
    [0.17, 2],
    [0.5, 4],
    [0.999999, 6],
  ])('turns %f into %i', (value, face) => {
    expect(rollDie(() => value)).toBe(face);
  });
});

describe('createSnakes', () => {
  it('puts every seat on the first cell and starts from the first one', () => {
    expect(createSnakes('medium', seats)).toEqual({ size: 'medium', seats, positions: [1, 1], turn: 0, winner: null });
  });
});

describe('playTurn', () => {
  it('walks the roll and passes the turn', () => {
    expect(playTurn(createGameAt(7), 2)).toEqual({
      state: { ...createSnakes('small', seats), positions: [9, 1], turn: 1 },
      move: { seat: 0, roll: 2, path: [8, 9], jump: null },
    });
  });

  it('climbs a ladder', () => {
    const { state, move } = playTurn(createGameAt(1), 2);

    expect(move.path).toEqual([2, 3]);
    expect(move.jump).toEqual({ from: 3, to: 14, kind: 'ladder' });
    expect(state.positions).toEqual([14, 1]);
  });

  it('slides down a snake', () => {
    const { state, move } = playTurn(createGameAt(15), 2);

    expect(move.path).toEqual([16, 17]);
    expect(move.jump).toEqual({ from: 17, to: 6, kind: 'snake' });
    expect(state.positions).toEqual([6, 1]);
  });

  it('wins without the exact number', () => {
    const { state, move } = playTurn(createGameAt(35), 5);

    expect(move.path).toEqual([36]);
    expect(state).toMatchObject({ positions: [36, 1], winner: 0, turn: 0 });
  });

  it('passes the turn after a six', () => {
    expect(playTurn(createGameAt(1), 6).state.turn).toBe(1);
  });

  it('gives the turn back to the first seat after the last one', () => {
    const { state, move } = playTurn({ ...createGameAt(1), turn: 1 }, 4);

    expect(move.seat).toBe(1);
    expect(state).toMatchObject({ positions: [1, 5], turn: 0 });
  });

  it('ignores turns after the win', () => {
    const won = playTurn(createGameAt(35), 1).state;
    const { state, move } = playTurn(won, 3);

    expect(state).toBe(won);
    expect(move).toEqual({ seat: 0, roll: 3, path: [], jump: null });
  });

  it('leaves the received state as it is', () => {
    const before = createGameAt(1);

    playTurn(before, 2);

    expect(before).toEqual(createGameAt(1));
  });

  it.each(GAME_SIZES)('plays a whole %s game through states that can be saved', (size) => {
    const random = createSequence(2026);
    let state = createSnakes(size, seats);
    expect(isValidSavedGame(state)).toBe(true);

    for (let turn = 0; turn < 1000 && state.winner === null; turn += 1) {
      state = playTurn(state, rollDie(random)).state;
      expect(isValidSavedGame(state)).toBe(true);
    }

    expect(state.winner).not.toBeNull();
  });
});
