import type { ComponentType, JSX } from 'preact';
import { TEXT } from '../content/text.it';
import type { BoxStyle, GameId, GameSize, GameStates, Seat } from '../data/model';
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
  sizeLabels: Readonly<Record<GameSize, string>>;
  create(size: GameSize, seats: Seat[]): GameStates[Game];
  sizePicture(size: GameSize): JSX.Element;
  savedPicture(saved: GameStates[Game]): JSX.Element;
  Screen: ComponentType<GameScreenProps<Game>>;
}

export type PlayableGame = 'snakes';

export const GAMES: { readonly [Game in PlayableGame]: GameDefinition<Game> } = {
  snakes: {
    title: TEXT.snakesName,
    sizeLabels: TEXT.boardSizes,
    create: createSnakes,
    sizePicture: (size) => <SnakesBoard size={size} />,
    savedPicture: (saved) => <SnakesBoard size={saved.size} seats={saved.seats} positions={saved.positions} />,
    Screen: SnakesScreen,
  },
};

/**
 * Tells whether the app has the screens of a game.
 */
export function isPlayable(game: GameId): game is PlayableGame {
  return game in GAMES;
}
