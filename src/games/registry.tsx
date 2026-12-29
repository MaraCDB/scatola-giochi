import type { ComponentType, JSX } from 'preact';
import { TEXT } from '../content/text.it';
import type { BoxStyle, GameId, GameSize, GameStates, Seat } from '../data/model';
import { Artwork } from '../ui/Artwork';
import { GooseBoard } from './goose/GooseBoard';
import { GooseScreen } from './goose/GooseScreen';
import { createGoose } from './goose/rules';
import { CardFace } from './memory/MemoryCard';
import { MemoryPicture } from './memory/MemoryPicture';
import { MemoryScreen } from './memory/MemoryScreen';
import { createMemory } from './memory/rules';
import type { SeatPicture } from './shared/SeatPawn';
import { createSnakes } from './snakes/rules';
import { SnakesBoard } from './snakes/SnakesBoard';
import { SnakesScreen } from './snakes/SnakesScreen';

export type GameScreenProps<Game extends GameId> = {
  ownerId: string;
  boxStyle: BoxStyle;
  initial: GameStates[Game];
  onLeave(): void;
};

export interface GameDefinition<Game extends GameId> {
  title: string;
  seatPicture: SeatPicture;
  sizeQuestion: string;
  sizeLabels: Readonly<Record<GameSize, string>>;
  create(size: GameSize, seats: Seat[]): GameStates[Game];
  sizePicture(size: GameSize): JSX.Element;
  savedPicture(saved: GameStates[Game]): JSX.Element;
  packageColors: { light: string; strong: string };
  packagePicture(): JSX.Element;
  Screen: ComponentType<GameScreenProps<Game>>;
}

export const GAMES: { readonly [Game in GameId]: GameDefinition<Game> } = {
  snakes: {
    title: TEXT.snakesName,
    seatPicture: 'pawn',
    sizeQuestion: TEXT.boardQuestion,
    sizeLabels: TEXT.boardSizes,
    create: createSnakes,
    sizePicture: (size) => <SnakesBoard size={size} />,
    savedPicture: (saved) => <SnakesBoard size={saved.size} seats={saved.seats} positions={saved.positions} />,
    packageColors: { light: '#bfe3f5', strong: '#2f8f83' },
    packagePicture: () => (
      <>
        <span class="package-board">
          <SnakesBoard size="small" />
        </span>
        <span class="package-die">
          <Artwork kind="item" id="die" />
        </span>
      </>
    ),
    Screen: SnakesScreen,
  },
  goose: {
    title: TEXT.gooseName,
    seatPicture: 'pawn',
    sizeQuestion: TEXT.boardQuestion,
    sizeLabels: TEXT.boardSizes,
    create: createGoose,
    sizePicture: (size) => <GooseBoard size={size} />,
    savedPicture: (saved) => (
      <GooseBoard size={saved.size} seats={saved.seats} positions={saved.positions} restingSeats={saved.resting} />
    ),
    packageColors: { light: '#f9ccd3', strong: '#c64b66' },
    packagePicture: () => (
      <>
        <span class="package-board package-spiral">
          <GooseBoard size="small" />
        </span>
        <span class="package-goose">
          <Artwork kind="figure" id="mother-goose" />
        </span>
      </>
    ),
    Screen: GooseScreen,
  },
  memory: {
    title: TEXT.memoryName,
    seatPicture: 'avatar',
    sizeQuestion: TEXT.cardsQuestion,
    sizeLabels: TEXT.memorySizes,
    create: (size, seats) => createMemory(size, seats, Math.random),
    sizePicture: (size) => <MemoryPicture size={size} />,
    savedPicture: (saved) => (
      <MemoryPicture
        size={saved.size}
        cards={saved.cards.map((item, index) => (saved.matchedBy[index] === null ? null : item))}
      />
    ),
    packageColors: { light: '#ffd98a', strong: '#ef8a2b' },
    packagePicture: () => (
      <>
        <span class="package-card package-card-back">
          <CardFace item={null} />
        </span>
        <span class="package-card package-card-face">
          <CardFace item="fish" />
        </span>
      </>
    ),
    Screen: MemoryScreen,
  },
};
