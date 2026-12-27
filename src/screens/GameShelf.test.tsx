import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { withTrialGames } from '../app/dev-games';
import { TEXT } from '../content/text.it';
import { GAME_IDS } from '../data/model';
import { GameShelf } from './GameShelf';

describe('GameShelf', () => {
  it.each([
    [1, 'fill'],
    [2, 'fill'],
    [3, 'grid'],
    [7, 'grid'],
  ])('lays %i games out as %s', (count, layout) => {
    const games = withTrialGames(GAME_IDS, `?games=${count}`);
    const { container } = render(<GameShelf games={games} onPlay={vi.fn()} />);

    expect(container.querySelector<HTMLElement>('.game-shelf')?.dataset.layout).toBe(layout);
    expect(screen.getAllByRole('button')).toHaveLength(count);
  });

  it('plays the touched game, with its name and picture on the package', async () => {
    const onPlay = vi.fn();
    render(<GameShelf games={GAME_IDS} onPlay={onPlay} />);
    const memory = screen.getByRole('button', { name: TEXT.memoryName });

    await fireEvent.click(memory);

    expect(onPlay).toHaveBeenCalledWith('memory');
    expect(memory.textContent).toContain(TEXT.memoryName);
    expect(memory.querySelectorAll('.package-picture .artwork').length).toBeGreaterThan(0);
  });
});
