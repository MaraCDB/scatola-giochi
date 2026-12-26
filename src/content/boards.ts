import type { GameSize } from '../data/model';

export interface Board {
  columns: number;
  jumps: Readonly<Record<number, number>>;
}

export const BOARDS: Readonly<Record<GameSize, Board>> = {
  small: { columns: 6, jumps: { 3: 14, 10: 21, 19: 30, 17: 6, 27: 16, 34: 23 } },
  medium: { columns: 8, jumps: { 4: 20, 13: 29, 25: 40, 36: 51, 18: 7, 34: 22, 47: 31, 61: 44 } },
  large: { columns: 10, jumps: { 5: 26, 14: 35, 31: 52, 44: 65, 58: 79, 23: 9, 48: 29, 64: 43, 87: 66, 97: 76 } },
};
