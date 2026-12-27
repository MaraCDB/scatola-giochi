import type { GameId } from '../data/model';
import { GAMES } from '../games/registry';
import { ChildButton } from '../ui/ChildButton';
import './game-shelf.css';

const MAX_GAMES_FILLING_THE_BOX = 2;

type GameShelfProps = { games: readonly GameId[]; onPlay(game: GameId): void };

/**
 * The games of the box, one package each. A few of them fill the box, more form a grid that scrolls inside it.
 */
export function GameShelf({ games, onPlay }: GameShelfProps) {
  return (
    <div class="game-shelf" data-layout={games.length > MAX_GAMES_FILLING_THE_BOX ? 'grid' : 'fill'}>
      {games.map((game, index) => {
        const { title, packageColors, packagePicture } = GAMES[game];
        return (
          <ChildButton key={index} class="game-package" label={title} onPress={() => onPlay(game)}>
            <span class="package-top" style={{ background: packageColors.light }}>
              <span class="package-art" aria-hidden="true">
                <span class="package-picture">{packagePicture()}</span>
              </span>
              <span class="package-name">{title}</span>
            </span>
            <span class="package-side" style={{ background: packageColors.strong }} />
          </ChildButton>
        );
      })}
    </div>
  );
}
