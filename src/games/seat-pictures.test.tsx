import { render } from '@testing-library/preact';
import type { ComponentChildren } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameId, Seat } from '../data/model';
import { makeProfiles, renderWithStore } from '../test/render-app';
import { GooseScreen } from './goose/GooseScreen';
import { createGoose } from './goose/rules';
import { MemoryScreen } from './memory/MemoryScreen';
import { createMemory } from './memory/rules';
import { GAMES } from './registry';
import { SeatPawn } from './shared/SeatPawn';
import { SetupScreen } from './shared/SetupScreen';
import { createSnakes } from './snakes/rules';
import { SnakesScreen } from './snakes/SnakesScreen';

vi.mock('../ui/art-images', () => ({
  artUrl: (kind: string, id: string) => (id === 'wood-dragon' ? undefined : `/${kind}/${id}.webp`),
}));

const [anna] = makeProfiles('Anna');
const owner = { ...anna, pawn: 'wood-dragon' as const };
const seats: Seat[] = [
  { kind: 'profile', profileId: owner.id, avatar: owner.avatar, pawn: owner.pawn },
  { kind: 'guest', avatar: 'cow', pawn: 'silver-hen' },
];
const snakes = { ...createSnakes('small', seats), positions: [1, 2] };
const memory = createMemory('small', seats, () => 0);
const ignore = () => undefined;
const idle = { party: null, onCelebrate: ignore, onLeave: ignore };

function seatPictures(screen: ComponentChildren) {
  const { container, unmount } = renderWithStore(screen);
  const pictures = [...container.querySelectorAll('.seat-pawn > .artwork')].map((picture) => picture.getAttribute('data-kind'));
  unmount();
  return pictures;
}

const goose = { ...createGoose('small', seats), positions: [2, 3] };

const setup = (game: GameId) => (
  <SetupScreen game={game} owner={owner} siblings={[]} onStart={ignore} onBack={ignore} />
);

describe('seat pictures', () => {
  afterEach(() => localStorage.clear());

  it('shows the pawn in snakes and goose, and the avatar in memory', () => {
    const snakesViews = {
      setup: seatPictures(setup('snakes')),
      turnRowAndBoard: seatPictures(<SnakesScreen ownerId={owner.id} boxStyle="tin" initial={snakes} {...idle} />),
      resumePicture: seatPictures(GAMES.snakes.savedPicture(snakes)),
      end: seatPictures(
        <SnakesScreen ownerId={owner.id} boxStyle="tin" initial={{ ...snakes, winner: 0 }} {...idle} />,
      ),
    };
    const gooseViews = {
      setup: seatPictures(setup('goose')),
      turnRowAndBoard: seatPictures(<GooseScreen ownerId={owner.id} boxStyle="tin" initial={goose} {...idle} />),
      resumePicture: seatPictures(GAMES.goose.savedPicture(goose)),
      end: seatPictures(<GooseScreen ownerId={owner.id} boxStyle="tin" initial={{ ...goose, winner: 0 }} {...idle} />),
    };
    const memoryViews = {
      setup: seatPictures(setup('memory')),
      turnRow: seatPictures(<MemoryScreen ownerId={owner.id} boxStyle="tin" initial={memory} {...idle} />),
      end: seatPictures(
        <MemoryScreen
          ownerId={owner.id}
          boxStyle="tin"
          initial={{ ...memory, matchedBy: memory.cards.map(() => 0) }}
          {...idle}
        />,
      ),
    };

    expect(snakesViews).toEqual({
      setup: ['pawn', 'pawn'],
      turnRowAndBoard: ['pawn', 'pawn', 'pawn', 'pawn'],
      resumePicture: ['pawn', 'pawn'],
      end: ['pawn', 'pawn'],
    });
    expect(gooseViews).toEqual(snakesViews);
    expect(memoryViews).toEqual({
      setup: ['avatar'],
      turnRow: ['avatar', 'avatar'],
      end: ['avatar', 'avatar'],
    });
  });

  it('draws the pawn chosen by the seat, wooden without its file', () => {
    const { container } = render(<>{GAMES.snakes.savedPicture(snakes)}</>);
    const [wooden, silver] = container.querySelectorAll('.seat-pawn > .artwork');

    expect(wooden.getAttribute('data-material')).toBe('wood');
    expect(silver.getAttribute('src')).toContain('silver-hen');
  });

  it('stands every figure on the same round base, in the colour of the seat', () => {
    const fourSeats: Seat[] = Array.from({ length: 4 }, () => ({ kind: 'guest', avatar: 'cow', pawn: 'silver-hen' }));
    const { container } = render(<>{fourSeats.map((seat, index) => <SeatPawn key={index} seat={seat} index={index} picture="pawn" />)}</>);
    const bases = [...container.querySelectorAll('.seat-base')];

    const outlines = bases.map((base) => base.querySelector('path')!.getAttribute('d'));
    const colours = bases.map((base) => base.querySelectorAll('stop')[1].getAttribute('stop-color'));
    const gradientIds = bases.map((base) => base.querySelector('linearGradient')!.id);

    expect(new Set(outlines).size).toBe(1);
    expect(colours).toEqual(['#e2472f', '#2b7fc4', '#ffc61a', '#3f9d4f']);
    expect(new Set(gradientIds).size).toBe(4);
    expect(bases.map((base) => base.querySelector('path')!.getAttribute('fill'))).toEqual(gradientIds.map((id) => `url(#${id})`));
  });

  it('casts one ground shadow, painted under the base', () => {
    const { container } = render(<SeatPawn seat={seats[1]} index={0} picture="pawn" />);

    expect(container.querySelectorAll('.seat-shadow')).toHaveLength(1);
    expect(container.querySelector('.seat-shadow')!.nextElementSibling!.tagName).toBe('path');
  });
});
