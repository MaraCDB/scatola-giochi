import { ITEM_IDS, MEMORY_CARD_COUNTS, type GameSize, type MemoryState, type Seat } from '../../data/model';
import type { Random } from '../shared/random';

export const MEMORY_GRIDS: Readonly<Record<GameSize, { columns: number; rows: number }>> = {
  small: { columns: 3, rows: 2 },
  medium: { columns: 4, rows: 3 },
  large: { columns: 4, rows: 4 },
};

function shuffle<Item>(items: readonly Item[], random: Random): Item[] {
  const shuffled = [...items];
  for (let last = shuffled.length - 1; last > 0; last -= 1) {
    const picked = Math.floor(random() * (last + 1));
    [shuffled[last], shuffled[picked]] = [shuffled[picked], shuffled[last]];
  }
  return shuffled;
}

/**
 * Creates a new game with every card covered and the first seat to play. The pairs are drawn from all the items.
 */
export function createMemory(size: GameSize, seats: Seat[], random: Random): MemoryState {
  const items = shuffle(ITEM_IDS, random).slice(0, MEMORY_CARD_COUNTS[size] / 2);
  const cards = shuffle([...items, ...items], random);
  return { size, seats, cards, matchedBy: cards.map(() => null), faceUp: [], turn: 0 };
}

/**
 * Turns a card up. The second card of a pair gives both to the seat in turn, which plays again.
 * A card already found or already up, and a third card, return the same state.
 */
export function flipCard(state: MemoryState, index: number): MemoryState {
  const { cards, matchedBy, faceUp, turn } = state;
  if (faceUp.length === 2 || matchedBy[index] !== null || faceUp.includes(index)) return state;
  const [first] = faceUp;
  if (first === undefined || cards[first] !== cards[index]) return { ...state, faceUp: [...faceUp, index] };
  return {
    ...state,
    matchedBy: matchedBy.map((finder, card) => (card === first || card === index ? turn : finder)),
    faceUp: [],
  };
}

/**
 * Covers the two cards of a wrong pair and passes the turn. Without two open cards it returns the same state.
 */
export function hideMismatch(state: MemoryState): MemoryState {
  if (state.faceUp.length < 2) return state;
  return { ...state, faceUp: [], turn: (state.turn + 1) % state.seats.length };
}

/**
 * Tells whether every pair has been found.
 */
export function isMemoryFinished(state: MemoryState): boolean {
  return state.matchedBy.every((finder) => finder !== null);
}

/**
 * Seats with the most pairs, ties included, in seat order. It is empty while the game is not finished.
 */
export function memoryWinners(state: MemoryState): number[] {
  if (!isMemoryFinished(state)) return [];
  const foundCards = state.seats.map((_, seat) => state.matchedBy.filter((finder) => finder === seat).length);
  const mostCards = Math.max(...foundCards);
  return foundCards.flatMap((count, seat) => (count === mostCards ? [seat] : []));
}
