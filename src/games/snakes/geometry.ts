export interface Point {
  x: number;
  y: number;
}

const SNAKE_WAVE_IN_CELLS = 0.35;

/**
 * Returns where a cell, numbered from 1, sits on a board that zigzags upwards. Row 0 is the bottom one.
 */
export function cellPosition(cell: number, columns: number): { row: number; column: number } {
  const index = cell - 1;
  const row = Math.floor(index / columns);
  const offset = index % columns;
  return { row, column: row % 2 === 0 ? offset : columns - 1 - offset };
}

/**
 * Returns the centre of a cell on a square board of side 1, with y growing downwards.
 */
export function cellCenter(cell: number, columns: number): Point {
  const { row, column } = cellPosition(cell, columns);
  return { x: (column + 0.5) / columns, y: 1 - (row + 0.5) / columns };
}

/**
 * Returns the point of a snake at `t`, from its head cell at 0 to its tail cell at 1, on a board of side 1.
 * The body waves less than half a cell away from the straight line, so it never leaves the board.
 */
export function snakePoint(head: number, tail: number, columns: number, t: number): Point {
  const from = cellCenter(head, columns);
  const to = cellCenter(tail, columns);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const wave = ((SNAKE_WAVE_IN_CELLS / columns) * Math.sin(2 * Math.PI * t)) / Math.hypot(dx, dy);
  return { x: from.x + dx * t - dy * wave, y: from.y + dy * t + dx * wave };
}
