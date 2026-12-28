import { FARM_BOARDS } from '../../content/farm-boards';
import { SNAKES_CELL_COUNTS, type GameSize, type Seat, type SnakesState } from '../../data/model';
import type { Random } from '../shared/random';

export interface Jump {
  from: number;
  to: number;
  kind: 'ladder' | 'slide';
}

export interface Move {
  seat: number;
  roll: number;
  path: number[];
  jump: Jump | null;
}

const DIE_FACES = 6;
const START_CELL = 1;

/**
 * Rolls a die from 1 to 6, given a random source that returns values from 0 up to, but not including, 1.
 */
export function rollDie(random: Random): number {
  return 1 + Math.floor(random() * DIE_FACES);
}

/**
 * Creates a new game, with every seat on the first cell and the first seat to play.
 */
export function createSnakes(size: GameSize, seats: Seat[]): SnakesState {
  return { size, seats, positions: seats.map(() => START_CELL), turn: 0, winner: null };
}

function findJump(size: GameSize, cell: number): Jump | null {
  const to = FARM_BOARDS[size].jumps[cell];
  return to === undefined ? null : { from: cell, to, kind: to > cell ? 'ladder' : 'slide' };
}

/**
 * Moves the seat in turn by the roll, stopping at the last cell, and returns the new state with what happened.
 * The path holds the cells walked, without the starting cell and the target of a jump.
 * Once the game is won it returns the same state and a move without path.
 */
export function playTurn(state: SnakesState, roll: number): { state: SnakesState; move: Move } {
  const seat = state.turn;
  if (state.winner !== null) return { state, move: { seat, roll, path: [], jump: null } };
  const lastCell = SNAKES_CELL_COUNTS[state.size];
  const start = state.positions[seat];
  const landing = Math.min(start + roll, lastCell);
  const path = Array.from({ length: landing - start }, (_, step) => start + step + 1);
  const jump = findJump(state.size, landing);
  const position = jump?.to ?? landing;
  const hasWon = position === lastCell;
  return {
    state: {
      ...state,
      positions: state.positions.map((current, index) => (index === seat ? position : current)),
      turn: hasWon ? seat : (seat + 1) % state.seats.length,
      winner: hasWon ? seat : null,
    },
    move: { seat, roll, path, jump },
  };
}
