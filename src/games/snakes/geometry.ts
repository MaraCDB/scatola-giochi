/**
 * Returns where a cell, numbered from 1, sits on a board that zigzags upwards. Row 0 is the bottom one.
 */
export function cellPosition(cell: number, columns: number): { row: number; column: number } {
  const index = cell - 1;
  const row = Math.floor(index / columns);
  const offset = index % columns;
  return { row, column: row % 2 === 0 ? offset : columns - 1 - offset };
}
