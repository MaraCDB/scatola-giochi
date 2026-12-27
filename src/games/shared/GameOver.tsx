import { TEXT } from '../../content/text.it';
import type { Seat } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { SeatPawn, type SeatPicture } from './SeatPawn';
import './game.css';

type GameOverProps = {
  seats: Seat[];
  picture: SeatPicture;
  winners: number[];
  stars: number;
  onReplay(): void;
  onLeave(): void;
};

/**
 * End of a game: every player at the same size, a crown on the winners, the stars won, the same for everyone, and the
 * pictures to play again or go home.
 */
export function GameOver({ seats, picture, winners, stars, onReplay, onLeave }: GameOverProps) {
  return (
    <div class="game-over">
      <ul class="final-row" aria-hidden="true">
        {seats.map((seat, index) => (
          <li key={index} data-winner={winners.includes(index) ? true : undefined}>
            <span class="crown-place">{winners.includes(index) && <Artwork kind="item" id="crown" />}</span>
            <SeatPawn seat={seat} index={index} picture={picture} />
          </li>
        ))}
      </ul>
      <div class="won-stars" role="img" aria-label={TEXT.starsWon(stars)}>
        {Array.from({ length: stars }, (_, index) => (
          <Icon key={index} name="star" />
        ))}
      </div>
      <div class="final-choices">
        <ChildButton label={TEXT.playAgain} onPress={onReplay}>
          <Icon name="replay" />
        </ChildButton>
        <ChildButton label={TEXT.backToBox} onPress={onLeave}>
          <Icon name="home" />
        </ChildButton>
      </div>
    </div>
  );
}
