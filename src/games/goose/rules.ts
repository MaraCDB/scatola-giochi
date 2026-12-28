import { GOOSE_BOARDS, type GooseSpecial } from '../../content/goose-boards';
import { GOOSE_CELL_COUNTS, type GameSize, type GooseState, type Seat } from '../../data/model';

export interface Leg {
  path: number[];
  isJump: boolean;
  special: GooseSpecial | null;
}

export interface GooseMove {
  seat: number;
  roll: number;
  legs: Leg[];
}

const START_CELL = 1;

/**
 * Creates a new game, with every seat awake on the first cell and the first seat to play.
 */
export function createGoose(size: GameSize, seats: Seat[]): GooseState {
  return { size, seats, positions: seats.map(() => START_CELL), resting: seats.map(() => false), turn: 0, winner: null };
}

function walkPath(size: GameSize, from: number, roll: number): number[] {
  const landing = Math.min(from + roll, GOOSE_CELL_COUNTS[size]);
  return Array.from({ length: landing - from }, (_, step) => from + step + 1);
}

function followLegs(size: GameSize, roll: number, path: number[], isJump: boolean): Leg[] {
  const cell = path[path.length - 1];
  const special = GOOSE_BOARDS[size].specials[cell] ?? null;
  const leg = { path, isJump, special };
  if (special?.kind === 'goose') return [leg, ...followLegs(size, roll, walkPath(size, cell, roll), false)];
  if (special && 'to' in special) return [leg, ...followLegs(size, roll, [special.to], true)];
  return [leg];
}

function nextSeat(state: GooseState): number {
  return (state.turn + 1) % state.seats.length;
}

/**
 * Moves the seat in turn by the roll, stopping at the last cell, and returns the new state with what happened.
 * Each leg holds the cells it goes through, without the one it starts from, and the special of the cell it ends on:
 * a goose starts another leg with the same roll, a bridge, maze or puddle adds a jump, a barn, well or fence
 * makes the seat rest. Once the game is won, or while the seat in turn rests, it returns the same state and no legs.
 */
export function playTurn(state: GooseState, roll: number): { state: GooseState; move: GooseMove } {
  const seat = state.turn;
  if (state.winner !== null || state.resting[seat]) return { state, move: { seat, roll, legs: [] } };
  const legs = followLegs(state.size, roll, walkPath(state.size, state.positions[seat], roll), false);
  const lastLeg = legs[legs.length - 1];
  const position = lastLeg.path.at(-1) ?? state.positions[seat];
  const mustRest = lastLeg.special !== null;
  const hasWon = position === GOOSE_CELL_COUNTS[state.size];
  return {
    state: {
      ...state,
      positions: state.positions.map((current, index) => (index === seat ? position : current)),
      resting: state.resting.map((current, index) => (index === seat ? mustRest : current)),
      turn: hasWon ? seat : nextSeat(state),
      winner: hasWon ? seat : null,
    },
    move: { seat, roll, legs },
  };
}

/**
 * Skips the seat in turn if it is resting, waking it up. Otherwise it returns the same state.
 */
export function passTurn(state: GooseState): GooseState {
  const seat = state.turn;
  if (!state.resting[seat]) return state;
  return { ...state, resting: state.resting.map((current, index) => index !== seat && current), turn: nextSeat(state) };
}
