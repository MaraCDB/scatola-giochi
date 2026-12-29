import { TEXT } from '../../content/text.it';
import type { BoardId, Seat } from '../../data/model';
import { useAppData } from '../../data/store-context';
import { Artwork } from '../../ui/Artwork';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { SeatPawn, type SeatPicture } from './SeatPawn';
import { gameResult, seatName } from './seats';
import './game.css';

const LONG_NAME_LENGTH = 12;
const LONG_RESULT_LENGTH = 25;
const CROWDED_RESULT_LENGTH = 40;

type GameOverProps = {
  seats: Seat[];
  picture: SeatPicture;
  winners: number[];
  stars: number;
  scene?: BoardId;
  onReplay(): void;
  onLeave(): void;
};

/**
 * End of a game: the congratulations, every player at the same height with a crown on the winners, the stars won, the
 * same for everyone, and the pictures to play again or go home. The `scene` fills the box behind the sheet.
 */
export function GameOver({ seats, picture, winners, stars, scene, onReplay, onLeave }: GameOverProps) {
  const { profiles } = useAppData();
  const result = gameResult(seats, winners, profiles);
  const names = seats.map((_, index) => seatName(seats, index, profiles));
  const longestWord = Math.max(...names.flatMap((name) => name.split(' ')).map((word) => word.length));
  const isCrowded = result.length > CROWDED_RESULT_LENGTH || names.some((name) => name.length > LONG_NAME_LENGTH);

  return (
    <>
      {scene && (
        <div class="final-scene">
          <Artwork kind="board" id={scene} />
        </div>
      )}
      <div class="game-over">
        <div
          class="final-sheet"
          data-long={result.length > LONG_RESULT_LENGTH ? true : undefined}
          data-crowded={isCrowded ? true : undefined}
          style={{ '--seats': seats.length, '--longest-word': longestWord }}
        >
          <div class="final-result">
            <h2 class="final-heading">{result}</h2>
            <ul class="final-row" aria-hidden="true">
              {seats.map((seat, index) => (
                <li key={index} data-winner={winners.includes(index) ? true : undefined}>
                  <span class="crown-place">{winners.includes(index) && <Artwork kind="item" id="crown" />}</span>
                  <SeatPawn seat={seat} index={index} picture={picture} />
                  <span class="final-name">{names[index]}</span>
                </li>
              ))}
            </ul>
            <div class="won-stars" role="img" aria-label={TEXT.starsWon(stars)}>
              {Array.from({ length: stars }, (_, index) => (
                <Icon key={index} name="star" />
              ))}
            </div>
          </div>
          <div class="final-next">
            <p class="final-question">{TEXT.anotherGame}</p>
            <div class="final-choices">
              <ChildButton label={TEXT.playAgain} onPress={onReplay}>
                <Icon name="replay" />
              </ChildButton>
              <ChildButton label={TEXT.backToBox} onPress={onLeave}>
                <Icon name="home" />
              </ChildButton>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
