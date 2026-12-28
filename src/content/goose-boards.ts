import type { GameSize } from '../data/model';

export type RestKind = 'barn' | 'well' | 'fence';
export type MoveKind = 'bridge' | 'maze' | 'puddle';
export type GooseSpecial = { kind: 'goose' } | { kind: RestKind } | { kind: MoveKind; to: number };
export type Placed = readonly [x: number, y: number, size: number];

export interface GooseBoardLayout {
  turns: number;
  cellWidth: number;
  specials: Readonly<Record<number, GooseSpecial>>;
  coop: Placed;
  mother: Placed;
  sign: Placed;
}

export const GOOSE_DRAWING = { width: 882, height: 1152 };

const geese = (...cells: number[]): Record<number, GooseSpecial> =>
  Object.fromEntries(cells.map((cell) => [cell, { kind: 'goose' }]));

export const GOOSE_BOARDS: Readonly<Record<GameSize, GooseBoardLayout>> = {
  small: {
    turns: 1.5,
    cellWidth: 132.548,
    specials: {
      ...geese(5, 9, 14),
      6: { kind: 'bridge', to: 12 },
      11: { kind: 'barn' },
      19: { kind: 'puddle', to: 15 },
    },
    coop: [492, 505, 185],
    mother: [478, 690, 148],
    sign: [505, 345, 25],
  },
  medium: {
    turns: 2.25,
    cellWidth: 100.371,
    specials: {
      ...geese(5, 9, 14, 18, 23, 27, 32, 36),
      6: { kind: 'bridge', to: 12 },
      19: { kind: 'barn' },
      31: { kind: 'well' },
      39: { kind: 'maze', to: 33 },
    },
    coop: [445, 437, 165],
    mother: [450, 655, 138],
    sign: [342, 551, 21],
  },
  large: {
    turns: 3,
    cellWidth: 86.203,
    specials: {
      ...geese(5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59),
      6: { kind: 'bridge', to: 12 },
      19: { kind: 'barn' },
      31: { kind: 'well' },
      42: { kind: 'maze', to: 39 },
      52: { kind: 'fence' },
      58: { kind: 'puddle', to: 49 },
    },
    coop: [420, 482, 140],
    mother: [411, 640, 108],
    sign: [398, 756, 16.5],
  },
};
