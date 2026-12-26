import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { GAME_SIZES } from '../../data/model';
import { SnakesBoard } from './SnakesBoard';

const RAILS_PER_LADDER = 2;

describe('SnakesBoard', () => {
  it.each(GAME_SIZES)('gives every ladder of the %s board at least three rungs', (size) => {
    const { container } = render(<SnakesBoard size={size} />);

    const strokeCounts = [...container.querySelectorAll('.ladder')].map(
      (ladder) => ladder.getAttribute('d')!.split('M').length - 1,
    );

    expect(strokeCounts.length).toBeGreaterThan(0);
    expect(Math.min(...strokeCounts)).toBeGreaterThanOrEqual(RAILS_PER_LADDER + 3);
  });
});
