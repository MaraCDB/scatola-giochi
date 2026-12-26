import { render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { TEXT } from '../content/text.it';
import { LevelHeader } from './LevelHeader';

describe('LevelHeader', () => {
  it('shows the level and the stars of this level, filled and empty', () => {
    const { container } = render(<LevelHeader stars={9} />);

    expect(screen.getByRole('img', { name: TEXT.levelStatus(3, 3, 6) })).toBeDefined();
    expect(container.querySelector('.level-badge')?.textContent).toBe('3');
    expect(container.querySelectorAll('.level-star')).toHaveLength(6);
    expect(container.querySelectorAll('.level-star[data-filled]')).toHaveLength(3);
  });

  it.each([
    [0, '2', '1'],
    [2, '4', '1'],
    [6, '3', '2'],
    [12, '4', '2'],
    [20, '5', '2'],
  ])('lays out the stars of %i on at most two rows', (stars, columns, rows) => {
    const { container } = render(<LevelHeader stars={stars} />);
    const grid = container.querySelector<HTMLElement>('.level-stars')!;

    expect(grid.style.getPropertyValue('--columns')).toBe(columns);
    expect(grid.style.getPropertyValue('--rows')).toBe(rows);
  });
});
