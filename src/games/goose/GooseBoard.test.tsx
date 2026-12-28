import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { GOOSE_BOARDS } from '../../content/goose-boards';
import { GAME_SIZES, GOOSE_CELL_COUNTS, type Seat } from '../../data/model';
import { renderWithStore } from '../../test/render-app';
import { artUrl } from '../../ui/art-images';
import { placeOnCell } from '../shared/PathBoard';
import { GooseBoard } from './GooseBoard';
import { gooseShape } from './spiral';

const seats: Seat[] = Array.from({ length: 4 }, () => ({ kind: 'guest', avatar: 'cat', pawn: 'silver-cat' }));

function renderPlayers(positions: number[], restingSeats: boolean[]) {
  return renderWithStore(<GooseBoard size="small" seats={seats} positions={positions} restingSeats={restingSeats} />)
    .container;
}

const marks = (container: Element) => [...container.querySelectorAll('.resting-mark')];

describe('GooseBoard', () => {
  it.each(GAME_SIZES)('numbers every cell of the %s board in order', (size) => {
    const { container } = render(<GooseBoard size={size} />);

    expect([...container.querySelectorAll('.goose-number')].map((number) => number.textContent)).toEqual(
      Array.from({ length: GOOSE_CELL_COUNTS[size] }, (_, index) => `${index + 1}`),
    );
    expect(container.querySelectorAll('.goose-cell')).toHaveLength(GOOSE_CELL_COUNTS[size]);
    expect(container.querySelector('img[data-kind="board"]')).not.toBeNull();
    expect(container.querySelector('.goose-sign')!.textContent).toBe('ARRIVO');
  });

  it.each(GAME_SIZES)('draws a figure on each special cell of the %s board, plus the coop and mother goose', (size) => {
    const { container } = render(<GooseBoard size={size} />);
    const kinds = Object.values(GOOSE_BOARDS[size].specials).map(({ kind }) => kind);

    expect([...container.querySelectorAll('image')].map((image) => image.getAttribute('href'))).toEqual(
      (['coop', 'mother-goose', ...kinds] as const).map((id) => artUrl('figure', id)),
    );
  });

  it('colours the cells by what they are', () => {
    const { container } = render(<GooseBoard size="small" />);
    const tones = [...container.querySelectorAll<SVGElement>('.goose-cell')].map((cell) => cell.dataset.tone);

    expect([tones[0], tones[1], tones[4], tones[5], tones[20]]).toEqual(['odd', 'even', 'goose', 'special', 'finish']);
  });

  it('uses no ids, so several boards can share a page', () => {
    const { container } = render(<GooseBoard size="large" />);

    expect(container.querySelectorAll('[id]')).toHaveLength(0);
  });

  it('marks a lone resting pawn as asleep', () => {
    const container = renderPlayers([11, 3], [true, false]);

    expect(marks(container).map((mark) => mark.textContent)).toEqual(['zZz']);
    expect(marks(container)[0].closest<HTMLElement>('.board-pawn')!.dataset.cell).toBe('11');
  });

  it('shows no sleeping mark on a disc', () => {
    const container = renderPlayers([11, 11], [true, false]);

    expect(container.querySelectorAll('.seat-disc')).toHaveLength(2);
    expect(marks(container)).toHaveLength(0);
  });

  it.each(GAME_SIZES)('keeps every pawn and disc inside the %s board, on every cell', (size) => {
    const shape = gooseShape(size);
    const squares = Array.from({ length: GOOSE_CELL_COUNTS[size] }, (_, index) => index + 1).flatMap((cell) =>
      [1, 2, 3, 4].flatMap((count) => Array.from({ length: count }, (_, place) => placeOnCell(shape, cell, place, count))),
    );

    expect(Math.min(...squares.map(({ left }) => left))).toBeGreaterThanOrEqual(0);
    expect(Math.min(...squares.map(({ top }) => top))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...squares.map(({ left, size: side }) => left + side))).toBeLessThanOrEqual(1);
    expect(Math.max(...squares.map(({ top, size: side }) => top + side * shape.widthToHeight))).toBeLessThanOrEqual(1);
  });
});
