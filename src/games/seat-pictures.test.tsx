import { render } from '@testing-library/preact';
import type { ComponentChildren } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Seat } from '../data/model';
import { makeProfiles, renderWithStore } from '../test/render-app';
import { MemoryScreen } from './memory/MemoryScreen';
import { createMemory } from './memory/rules';
import { GAMES } from './registry';
import { SetupScreen } from './shared/SetupScreen';
import { createSnakes } from './snakes/rules';
import { SnakesScreen } from './snakes/SnakesScreen';

vi.mock('../ui/art-images', () => ({
  artUrl: (kind: string, id: string) => (id === 'gold-dragon' ? undefined : `/${kind}/${id}.webp`),
}));

const [anna] = makeProfiles('Anna');
const owner = { ...anna, pawn: 'gold-dragon' as const };
const seats: Seat[] = [
  { kind: 'profile', profileId: owner.id, avatar: owner.avatar, pawn: owner.pawn },
  { kind: 'guest', avatar: 'cow', pawn: 'silver-hen' },
];
const snakes = createSnakes('small', seats);
const memory = createMemory('small', seats, () => 0);
const ignore = () => undefined;

function seatPictures(screen: ComponentChildren) {
  const { container, unmount } = renderWithStore(screen);
  const pictures = [...container.querySelectorAll('.seat-pawn > .artwork')].map((picture) => picture.getAttribute('data-kind'));
  unmount();
  return pictures;
}

const setup = (game: 'snakes' | 'memory') => (
  <SetupScreen game={game} owner={owner} siblings={[]} onStart={ignore} onBack={ignore} />
);

describe('seat pictures', () => {
  afterEach(() => localStorage.clear());

  it('shows the pawn in snakes and the avatar in memory', () => {
    const snakesViews = {
      setup: seatPictures(setup('snakes')),
      turnRowAndBoard: seatPictures(<SnakesScreen ownerId={owner.id} boxStyle="tin" initial={snakes} onLeave={ignore} />),
      resumePicture: seatPictures(GAMES.snakes.savedPicture(snakes)),
      end: seatPictures(
        <SnakesScreen ownerId={owner.id} boxStyle="tin" initial={{ ...snakes, winner: 0 }} onLeave={ignore} />,
      ),
    };
    const memoryViews = {
      setup: seatPictures(setup('memory')),
      turnRow: seatPictures(<MemoryScreen ownerId={owner.id} boxStyle="tin" initial={memory} onLeave={ignore} />),
      end: seatPictures(
        <MemoryScreen
          ownerId={owner.id}
          boxStyle="tin"
          initial={{ ...memory, matchedBy: memory.cards.map(() => 0) }}
          onLeave={ignore}
        />,
      ),
    };

    expect(snakesViews).toEqual({
      setup: ['pawn', 'pawn'],
      turnRowAndBoard: ['pawn', 'pawn', 'pawn', 'pawn'],
      resumePicture: ['pawn', 'pawn'],
      end: ['pawn', 'pawn'],
    });
    expect(memoryViews).toEqual({
      setup: ['avatar'],
      turnRow: ['avatar', 'avatar'],
      end: ['avatar', 'avatar'],
    });
  });

  it('draws the pawn chosen by the seat, golden without its file', () => {
    const { container } = render(<>{GAMES.snakes.savedPicture(snakes)}</>);
    const [golden, silver] = container.querySelectorAll('.seat-pawn > .artwork');

    expect(golden.getAttribute('data-metal')).toBe('gold');
    expect(silver.getAttribute('src')).toContain('silver-hen');
  });
});
