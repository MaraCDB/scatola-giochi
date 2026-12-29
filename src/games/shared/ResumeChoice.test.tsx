import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../../content/text.it';
import type { BoxStyle, GameId, GameStates } from '../../data/model';
import { createSequence } from '../../test/random-sequence';
import { createTapper, makeProfiles, renderWithStore, saveData } from '../../test/render-app';
import { createGoose } from '../goose/rules';
import { createMemory } from '../memory/rules';
import { createSnakes } from '../snakes/rules';
import { ResumeChoice } from './ResumeChoice';
import { buildSeats } from './seats';

const [anna, bruno] = makeProfiles('Anna', 'Bruno');
const added = [{ kind: 'profile' as const, profile: bruno }];
const SAVED_GAMES: { [Game in GameId]: GameStates[Game] } = {
  snakes: createSnakes('small', buildSeats('snakes', anna, added)),
  goose: createGoose('small', buildSeats('goose', anna, added)),
  memory: createMemory('small', buildSeats('memory', anna, added), createSequence(2026)),
};

function renderChoice(game: GameId, boxStyle: BoxStyle = anna.boxStyle) {
  const onResume = vi.fn();
  const onNew = vi.fn();
  const tap = createTapper();
  saveData({ profiles: [anna, bruno] });
  renderWithStore(
    <ResumeChoice
      game={game}
      boxStyle={boxStyle}
      saved={SAVED_GAMES[game]}
      onResume={onResume}
      onNew={onNew}
      onBack={vi.fn()}
    />,
  );
  return { tap, onResume, onNew };
}

describe.each(['snakes', 'goose', 'memory'] as const)('ResumeChoice at %s', (game) => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows the names of the players in the card that resumes', () => {
    renderChoice(game);

    const card = screen.getByRole('button', { name: TEXT.resumeGame });

    expect([...card.querySelectorAll('.seat-name')].map((name) => name.textContent)).toEqual(['Anna', 'Bruno']);
  });

  it('lays the title, the card and the new game inside the box of the owner', () => {
    renderChoice(game, 'print');

    const box = document.querySelector<HTMLElement>('.box')!;

    expect(box.dataset.boxStyle).toBe('print');
    expect(box.querySelectorAll('.screen-title, .saved-card, .new-game-button')).toHaveLength(3);
    expect(box.querySelectorAll('.screen-header button')).toHaveLength(2);
  });

  it('resumes from anywhere on the card, and starts anew from the button below', async () => {
    const { tap, onResume, onNew } = renderChoice(game);

    await tap(screen.getByText('Bruno'));
    await tap(TEXT.newGame);

    expect(onResume).toHaveBeenCalledTimes(1);
    expect(onNew).toHaveBeenCalledTimes(1);
  });

  it('ignores the taps left over from the previous screen', async () => {
    const { onResume, onNew } = renderChoice(game);

    for (const name of [TEXT.resumeGame, TEXT.newGame]) await fireEvent.click(screen.getByRole('button', { name }));

    expect(onResume).not.toHaveBeenCalled();
    expect(onNew).not.toHaveBeenCalled();
  });
});
