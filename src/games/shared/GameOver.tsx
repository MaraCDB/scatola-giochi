import { TEXT } from '../../content/text.it';
import type { Seat } from '../../data/model';
import { useAppData } from '../../data/store-context';
import { Artwork } from '../../ui/Artwork';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { ToyBox } from '../../ui/ToyBox';
import { pendingCelebration } from '../../progress/celebration';
import { SeatPawn, type SeatPicture } from './SeatPawn';
import { gameResult, seatName } from './seats';
import '../../ui/level-header.css';
import './game.css';

const LONG_NAME_LENGTH = 12;
const LONG_RESULT_LENGTH = 25;
const CROWDED_RESULT_LENGTH = 40;

type GameOverProps = {
  ownerId: string;
  seats: Seat[];
  picture: SeatPicture;
  winners: number[];
  stars: number;
  onReplay(): void;
  onLeave(): void;
  onCelebrate(): void;
};

/**
 * End of a game: the congratulations, every player at the same height with a crown on the winners, the stars won, the
 * same for everyone, and the pictures to play again or go home. While the owner of the game has a party waiting, its
 * box takes their place and `onCelebrate` opens it. The farm fills the box behind the sheet.
 */
export function GameOver(props: GameOverProps) {
  const { ownerId, seats, picture, winners, stars, onReplay, onLeave, onCelebrate } = props;
  const { profiles } = useAppData();
  const owner = profiles.find((profile) => profile.id === ownerId);
  const [party] = owner ? pendingCelebration(owner) : [];
  const result = gameResult(seats, winners, profiles);
  const names = seats.map((_, index) => seatName(seats, index, profiles));
  const longestWord = Math.max(...names.flatMap((name) => name.split(' ')).map((word) => word.length));
  const isCrowded = result.length > CROWDED_RESULT_LENGTH || names.some((name) => name.length > LONG_NAME_LENGTH);

  return (
    <>
      <div class="final-scene">
        <Artwork kind="board" id="farm-end" />
      </div>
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
            {owner && party ? (
              <ChildButton class="end-gift" label={TEXT.openParty(party.level)} onPress={onCelebrate}>
                <span class="rays" />
                <span class="end-gift-box nudge">
                  <ToyBox boxStyle={owner.boxStyle} />
                </span>
                <span class="level-badge big-shield">{party.level}</span>
              </ChildButton>
            ) : (
              <>
                <p class="final-question">{TEXT.anotherGame}</p>
                <div class="final-choices">
                  <ChildButton label={TEXT.playAgain} onPress={onReplay}>
                    <Icon name="replay" />
                  </ChildButton>
                  <ChildButton label={TEXT.backToBox} onPress={onLeave}>
                    <Icon name="home" />
                  </ChildButton>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
