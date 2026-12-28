import { describe, expect, it } from 'vitest';
import { GOOSE_BOARDS, type GooseSpecial } from '../../content/goose-boards';
import { GAME_SIZES, type GameSize, type GooseState, type Seat } from '../../data/model';
import { createSequence } from '../../test/random-sequence';
import { rollDie } from '../shared/die-roll';
import { createGoose, passTurn, playTurn, type Leg } from './rules';

const seats: Seat[] = [
  { kind: 'guest', avatar: 'cat', pawn: 'silver-cat' },
  { kind: 'bot', avatar: 'cow', pawn: 'silver-cow' },
  { kind: 'guest', avatar: 'dragon', pawn: 'silver-dragon' },
  { kind: 'guest', avatar: 'rabbit', pawn: 'silver-rabbit' },
];
const twoSeats = seats.slice(0, 2);

const goose: GooseSpecial = { kind: 'goose' };
const bridge: GooseSpecial = { kind: 'bridge', to: 12 };
const barn: GooseSpecial = { kind: 'barn' };

function walk(path: number[], special: GooseSpecial | null = null): Leg {
  return { path, isJump: false, special };
}

function jump(to: number): Leg {
  return { path: [to], isJump: true, special: null };
}

function createGameAt(size: GameSize, position: number): GooseState {
  return { ...createGoose(size, twoSeats), positions: [position, 1] };
}

function specialsOf(size: GameSize): [number, GooseSpecial][] {
  return Object.entries(GOOSE_BOARDS[size].specials).map(([cell, special]) => [Number(cell), special]);
}

describe('createGoose', () => {
  it('puts every seat awake on the first cell and starts from the first one', () => {
    expect(createGoose('medium', twoSeats)).toEqual({
      size: 'medium', seats: twoSeats, positions: [1, 1], resting: [false, false], turn: 0, winner: null,
    });
  });
});

describe('playTurn', () => {
  it.each<[GameSize, number, number, Leg[]]>([
    ['small', 1, 4, [walk([2, 3, 4, 5], goose), walk([6, 7, 8, 9], goose), walk([10, 11, 12, 13])]],
    ['small', 1, 5, [walk([2, 3, 4, 5, 6], bridge), jump(12)]],
    ['small', 4, 1, [walk([5], goose), walk([6], bridge), jump(12)]],
    ['small', 8, 6, [walk([9, 10, 11, 12, 13, 14], goose), walk([15, 16, 17, 18, 19, 20])]],
    ['small', 18, 1, [walk([19], { kind: 'puddle', to: 15 }), jump(15)]],
    ['medium', 33, 3, [walk([34, 35, 36], goose), walk([37, 38, 39], { kind: 'maze', to: 33 }), jump(33)]],
    ['large', 57, 2, [walk([58, 59], goose), walk([60, 61])]],
  ])('on the %s board, from %i with a %i, goes leg by leg and passes the turn', (size, start, roll, legs) => {
    const { state, move } = playTurn(createGameAt(size, start), roll);

    expect(move).toEqual({ seat: 0, roll, legs });
    expect(state).toMatchObject({ positions: [legs.at(-1)?.path.at(-1), 1], resting: [false, false], turn: 1, winner: null });
  });

  it.each<[GameSize, number, number, Leg[]]>([
    ['small', 8, 3, [walk([9, 10, 11], barn)]],
    ['medium', 17, 1, [walk([18], goose), walk([19], barn)]],
  ])('on the %s board, from %i with a %i, stops to rest and passes the turn', (size, start, roll, legs) => {
    const { state, move } = playTurn(createGameAt(size, start), roll);

    expect(move.legs).toEqual(legs);
    expect(state).toMatchObject({ positions: [legs.at(-1)?.path.at(-1), 1], resting: [true, false], turn: 1, winner: null });
  });

  it.each<[GameSize, number, number, Leg[]]>([
    ['small', 18, 6, [walk([19, 20, 21])]],
    ['large', 53, 6, [walk([54, 55, 56, 57, 58, 59], goose), walk([60, 61, 62, 63])]],
  ])('on the %s board, from %i with a %i, wins on the last cell', (size, start, roll, legs) => {
    const { state, move } = playTurn(createGameAt(size, start), roll);

    expect(move.legs).toEqual(legs);
    expect(state).toMatchObject({ positions: [legs.at(-1)?.path.at(-1), 1], resting: [false, false], turn: 0, winner: 0 });
  });

  describe.each(GAME_SIZES)('on the special cells of the %s board', (size) => {
    const specials = specialsOf(size);

    it.each(specials.filter(([, special]) => special.kind === 'goose'))('walks the roll again from the goose on %i', (cell) => {
      const { move } = playTurn(createGameAt(size, cell - 1), 1);

      expect(move.legs[0]).toEqual(walk([cell], goose));
      expect(move.legs[1]).toEqual(walk([cell + 1], GOOSE_BOARDS[size].specials[cell + 1] ?? null));
    });

    it.each(specials.flatMap(([cell, special]) => ('to' in special ? [[cell, special] as const] : [])))(
      'jumps away from %i',
      (cell, special) => {
        const { state, move } = playTurn(createGameAt(size, cell - 1), 1);

        expect(move.legs).toEqual([walk([cell], special), jump(special.to)]);
        expect(state).toMatchObject({ positions: [special.to, 1], resting: [false, false] });
      },
    );

    it.each(specials.filter(([, special]) => special.kind !== 'goose' && !('to' in special)))(
      'rests on %i',
      (cell, special) => {
        const { state, move } = playTurn(createGameAt(size, cell - 1), 1);

        expect(move.legs).toEqual([walk([cell], special)]);
        expect(state).toMatchObject({ positions: [cell, 1], resting: [true, false] });
      },
    );
  });

  it('passes the turn to the next seat even if it rests', () => {
    const { state } = playTurn({ ...createGameAt('small', 1), resting: [false, true] }, 2);

    expect(state).toMatchObject({ turn: 1, resting: [false, true] });
  });

  it('gives the turn back to the first seat after the last one', () => {
    const { state, move } = playTurn({ ...createGameAt('small', 1), turn: 1 }, 2);

    expect(move.seat).toBe(1);
    expect(state).toMatchObject({ positions: [1, 3], turn: 0 });
  });

  it('ignores turns after the win', () => {
    const won = playTurn(createGameAt('small', 20), 1).state;
    const { state, move } = playTurn(won, 3);

    expect(state).toBe(won);
    expect(move).toEqual({ seat: 0, roll: 3, legs: [] });
  });

  it('ignores the roll of a resting seat', () => {
    const resting: GooseState = { ...createGameAt('small', 11), resting: [true, false] };
    const { state, move } = playTurn(resting, 3);

    expect(state).toBe(resting);
    expect(move).toEqual({ seat: 0, roll: 3, legs: [] });
  });

  it('leaves the received state as it is', () => {
    const before = createGameAt('small', 8);

    playTurn(before, 3);

    expect(before).toEqual(createGameAt('small', 8));
  });
});

describe('passTurn', () => {
  it('makes a seat skip one turn only', () => {
    const inBarn = playTurn(createGameAt('small', 8), 3).state;
    const otherPlayed = playTurn(inBarn, 2).state;
    const skipped = passTurn(otherPlayed);
    const back = playTurn(playTurn(skipped, 2).state, 2).state;

    expect(skipped).toMatchObject({ positions: [11, 3], resting: [false, false], turn: 1 });
    expect(back).toMatchObject({ positions: [13, 7], resting: [false, false], turn: 1 });
  });

  it('wakes two resting seats and gives the turn back to the first one', () => {
    const allResting: GooseState = { ...createGoose('small', twoSeats), resting: [true, true] };

    expect(passTurn(passTurn(allResting))).toMatchObject({ resting: [false, false], turn: 0 });
    expect(allResting).toEqual({ ...createGoose('small', twoSeats), resting: [true, true] });
  });

  it('returns the same state when the seat in turn is awake', () => {
    const state: GooseState = { ...createGoose('small', twoSeats), resting: [false, true] };

    expect(passTurn(state)).toBe(state);
  });
});

describe('whole games', () => {
  it.each(GAME_SIZES)('ends 300 %s games within 400 turns', (size) => {
    const random = createSequence(2026);

    for (let game = 0; game < 300; game += 1) {
      let state = createGoose(size, seats.slice(0, 2 + (game % 3)));
      for (let turn = 0; turn < 400 && state.winner === null; turn += 1) {
        state = state.resting[state.turn] ? passTurn(state) : playTurn(state, rollDie(random)).state;
      }

      expect(state.winner).not.toBeNull();
    }
  });
});
