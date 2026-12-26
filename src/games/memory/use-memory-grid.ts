import type { GameSize } from '../../data/model';
import { usePortrait } from '../../ui/use-portrait';
import { MEMORY_GRIDS } from './rules';

/**
 * Columns and rows of the cards on the screen: those of `MEMORY_GRIDS` in landscape, swapped in portrait.
 */
export function useMemoryGrid(size: GameSize): { columns: number; rows: number } {
  const isPortrait = usePortrait();
  const { columns, rows } = MEMORY_GRIDS[size];
  return isPortrait ? { columns: rows, rows: columns } : { columns, rows };
}
