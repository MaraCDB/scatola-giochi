import { useId, useLayoutEffect } from 'preact/hooks';
import { TEXT } from '../../content/text.it';
import type { GameId, Profile, Seat } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { useViewFocus } from '../../ui/useViewFocus';
import { GAMES } from '../registry';
import { findFreePawn } from './pawns';
import { SeatPawn } from './SeatPawn';
import { findFreeAvatar, HAS_ROBOT, profileSeat, type AddedPlayer } from './seats';

type SeatChooserProps = {
  game: GameId;
  siblings: readonly Profile[];
  seats: readonly Seat[];
  isLeftoverTap(): boolean;
  onChoose(player: AddedPlayer): void;
  onClose(): void;
};

/**
 * Dialog over the setup screen to choose who takes the next seat, among the `siblings` not seated, a guest and, when
 * the game has one that is not seated, the robot. It takes the focus when it appears; the close button, a tap outside
 * and Escape call `onClose`.
 */
export function SeatChooser({ game, siblings, seats, isLeftoverTap, onChoose, onClose }: SeatChooserProps) {
  const focusTarget = useViewFocus('chooser');
  const questionId = useId();
  const { seatPicture } = GAMES[game];
  const isRobotOffered = HAS_ROBOT[game] && seats.every((seat) => seat.kind !== 'bot');

  useLayoutEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  function tap(action: () => void) {
    return () => {
      if (!isLeftoverTap()) action();
    };
  }

  const close = tap(onClose);
  const choose = (player: AddedPlayer) => tap(() => onChoose(player));

  return (
    <div
      class="chooser-shade"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={focusTarget}
        class="setup-panel chooser"
        role="dialog"
        aria-modal="true"
        aria-labelledby={questionId}
        tabIndex={-1}
      >
        <div class="chooser-header">
          <h2 id={questionId} class="panel-question">
            {TEXT.seatQuestion}
          </h2>
          <ChildButton class="chooser-close" label={TEXT.close} onPress={close}>
            <Icon name="close" />
          </ChildButton>
        </div>
        <div class="chooser-choices">
          {siblings.map((sibling) => (
            <ChildButton key={sibling.id} label={sibling.name} onPress={choose({ kind: 'profile', profile: sibling })}>
              <Artwork kind="avatar" id={sibling.avatar} />
              {seatPicture === 'pawn' && (
                <span class="chooser-pawn">
                  <SeatPawn seat={profileSeat(sibling)} index={seats.length} picture={seatPicture} />
                </span>
              )}
              <span class="chooser-name">{sibling.name}</span>
            </ChildButton>
          ))}
          <ChildButton
            label={TEXT.guest}
            onPress={choose({ kind: 'guest', look: { avatar: findFreeAvatar(seats), pawn: findFreePawn(seats) } })}
          >
            <Icon name="guest" />
            <span class="chooser-name">{TEXT.guest}</span>
          </ChildButton>
          {isRobotOffered && (
            <ChildButton label={TEXT.robot} onPress={choose({ kind: 'bot' })}>
              <Icon name="robot" />
              <span class="chooser-name">{TEXT.robot}</span>
            </ChildButton>
          )}
        </div>
      </div>
    </div>
  );
}
