import { describe, expect, it } from 'vitest';
import {
  emptyAppData,
  GAME_SIZES,
  ITEM_IDS,
  MEMORY_CARD_COUNTS,
  type ItemId,
  type MemoryState,
  type Seat,
} from '../../data/model';
import { createProfile } from '../../data/profiles';
import { upgradeAndValidate } from '../../data/validate';
import { createSequence } from '../../test/random-sequence';
import { createMemory, flipCard, hideMismatch, isMemoryFinished, MEMORY_GRIDS, memoryWinners } from './rules';

const seats: Seat[] = [
  { kind: 'guest', avatar: 'cat', pawn: 'silver-cat' },
  { kind: 'guest', avatar: 'cow', pawn: 'silver-cow' },
  { kind: 'guest', avatar: 'dragon', pawn: 'silver-dragon' },
];

const cards: ItemId[] = ['die', 'cat', 'die', 'yarn', 'cat', 'yarn'];

function createGame(changes: Partial<MemoryState> = {}): MemoryState {
  return { size: 'small', seats, cards, matchedBy: cards.map(() => null), faceUp: [], turn: 0, ...changes };
}

function flipCards(state: MemoryState, ...indexes: number[]): MemoryState {
  return indexes.reduce(flipCard, state);
}

function countByItem(dealt: readonly ItemId[]): number[] {
  return [...new Set(dealt)].map((item) => dealt.filter((card) => card === item).length);
}

function isValidSavedGame(game: MemoryState): boolean {
  const profile = createProfile({ name: 'Sofia', avatar: 'cat', startStyle: 'tin' }, new Date('2026-12-26'));
  const document = { ...emptyAppData(), profiles: [{ ...profile, savedGames: { snakes: null, goose: null, memory: game } }] };
  return upgradeAndValidate(document).status === 'ok';
}

describe('MEMORY_GRIDS', () => {
  it.each(GAME_SIZES)('has one place for each card of a %s game', (size) => {
    const { columns, rows } = MEMORY_GRIDS[size];

    expect(columns * rows).toBe(MEMORY_CARD_COUNTS[size]);
  });
});

describe('createMemory', () => {
  it.each([
    ['small', 6],
    ['medium', 12],
    ['large', 16],
  ] as const)('deals each item twice in a %s game of %i cards', (size, count) => {
    const game = createMemory(size, seats, createSequence(2026));

    expect(game.cards).toHaveLength(count);
    expect(countByItem(game.cards)).toEqual(Array(count / 2).fill(2));
    expect(game).toMatchObject({ size, seats, matchedBy: Array(count).fill(null), faceUp: [], turn: 0 });
  });

  it('is repeatable with the same random', () => {
    expect(createMemory('large', seats, createSequence(7))).toEqual(createMemory('large', seats, createSequence(7)));
    expect(createMemory('large', seats, createSequence(7)).cards).not.toEqual(
      createMemory('large', seats, createSequence(8)).cards,
    );
  });

  it('draws the pairs from all the items', () => {
    const random = createSequence(2026);
    const drawn = new Set(Array.from({ length: 50 }, () => createMemory('small', seats, random).cards).flat());

    expect(drawn.size).toBe(ITEM_IDS.length);
  });
});

describe('flipCard', () => {
  it('turns the first card up', () => {
    expect(flipCard(createGame(), 1)).toEqual(createGame({ faceUp: [1] }));
  });

  it('keeps the turn after a pair', () => {
    expect(flipCards(createGame({ turn: 1 }), 0, 2)).toEqual(
      createGame({ turn: 1, matchedBy: [1, null, 1, null, null, null] }),
    );
  });

  it('keeps a wrong pair open', () => {
    expect(flipCards(createGame(), 0, 1)).toEqual(createGame({ faceUp: [0, 1] }));
  });

  it('ignores a third card', () => {
    const open = flipCards(createGame(), 0, 1);

    expect(flipCard(open, 3)).toBe(open);
  });

  it('ignores a second tap on the same card', () => {
    const open = flipCard(createGame(), 0);

    expect(flipCard(open, 0)).toBe(open);
  });

  it('ignores a card already found', () => {
    const found = flipCards(createGame(), 0, 2);

    expect(flipCard(found, 2)).toBe(found);
  });

  it.each([-1, 6])('ignores the missing card %i', (index) => {
    const game = createGame();

    expect(flipCard(game, index)).toBe(game);
  });

  it('leaves the received state as it is', () => {
    const before = createGame({ faceUp: [0] });

    flipCard(before, 2);

    expect(before).toEqual(createGame({ faceUp: [0] }));
  });
});

describe('hideMismatch', () => {
  it('passes the turn after a mismatch', () => {
    expect(hideMismatch(flipCards(createGame(), 0, 1))).toEqual(createGame({ turn: 1 }));
  });

  it('gives the turn back to the first seat after the last one', () => {
    expect(hideMismatch(createGame({ faceUp: [0, 1], turn: 2 }))).toEqual(createGame());
  });

  it('keeps the turn of a player who is alone', () => {
    const alone = createGame({ seats: [seats[0]], faceUp: [0, 1] });

    expect(hideMismatch(alone).turn).toBe(0);
  });

  it.each([[[]], [[0]]])('does nothing with the open cards %j', (faceUp) => {
    const game = createGame({ faceUp });

    expect(hideMismatch(game)).toBe(game);
  });
});

describe('isMemoryFinished', () => {
  it('waits for the last pair', () => {
    expect(isMemoryFinished(createGame({ matchedBy: [0, 0, 0, null, 0, null] }))).toBe(false);
    expect(isMemoryFinished(createGame({ matchedBy: [0, 0, 0, 1, 0, 1] }))).toBe(true);
  });
});

describe('memoryWinners', () => {
  it('names nobody before the end', () => {
    expect(memoryWinners(createGame({ matchedBy: [0, null, 0, null, null, null] }))).toEqual([]);
  });

  it('crowns the seat with the most pairs', () => {
    expect(memoryWinners(createGame({ matchedBy: [1, 0, 1, 1, 0, 1] }))).toEqual([1]);
  });

  it('crowns every tied player', () => {
    expect(memoryWinners(createGame({ matchedBy: [0, 1, 0, 2, 1, 2] }))).toEqual([0, 1, 2]);
  });
});

describe('a whole game', () => {
  it.each(GAME_SIZES)('goes through states that can be saved in a %s game', (size) => {
    const random = createSequence(2026);
    let state = createMemory(size, seats, random);
    expect(isValidSavedGame(state)).toBe(true);

    for (let tap = 0; tap < 2000 && !isMemoryFinished(state); tap += 1) {
      state = flipCard(state, Math.floor(random() * state.cards.length));
      expect(isValidSavedGame(state)).toBe(true);
      state = hideMismatch(state);
      expect(isValidSavedGame(state)).toBe(true);
    }

    expect(isMemoryFinished(state)).toBe(true);
    expect(memoryWinners(state)).not.toEqual([]);
  });
});
