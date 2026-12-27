import { useRef, useState } from 'preact/hooks';
import { TEXT } from '../../content/text.it';
import {
  GAME_SIZES,
  MAX_SEATS,
  type AvatarId,
  type GameId,
  type GameSize,
  type Profile,
  type Seat,
} from '../../data/model';
import { unlocked } from '../../progress/unlocks';
import { Artwork } from '../../ui/Artwork';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { GAMES } from '../registry';
import { GameHeader } from './GameHeader';
import { findFreePawn } from './pawns';
import { SeatPawn } from './SeatPawn';
import { buildSeats, findFreeAvatar, HAS_ROBOT, seatName, type GuestLook } from './seats';
import './setup.css';

type SetupScreenProps = {
  game: GameId;
  owner: Profile;
  siblings: readonly Profile[];
  onStart(seats: Seat[], size: GameSize): void;
  onBack(): void;
};

/**
 * Choice of players and size for a new game. `onStart` is called at most once.
 */
export function SetupScreen({ game, owner, siblings, onStart, onBack }: SetupScreenProps) {
  const focusTarget = useViewFocus('setup');
  const isLeftoverTap = useTapSettle('setup');
  const [chosenIds, setChosenIds] = useState<string[]>([]);
  const [guests, setGuests] = useState<GuestLook[]>([]);
  const [isBotAsked, setIsBotAsked] = useState(false);
  const [size, setSize] = useState<GameSize>('small');
  const [robotHopCount, setRobotHopCount] = useState(0);
  const hasStarted = useRef(false);
  const addGuestButton = useRef<HTMLButtonElement>(null);
  const { title, sizeLabels, sizePicture, seatPicture } = GAMES[game];
  const openSizes = unlocked(owner).sizes[game];

  const chosen = chosenIds.flatMap((id) => siblings.find((sibling) => sibling.id === id) ?? []);
  const seats = buildSeats(game, owner, chosen, guests, isBotAsked);
  const isOwnerAlone = chosen.length + guests.length === 0;
  const hasBot = seats.some((seat) => seat.kind === 'bot');
  const isFull = seats.length === MAX_SEATS;
  const profiles = [owner, ...siblings];

  function tap(action: () => void) {
    return () => {
      if (!isLeftoverTap()) action();
    };
  }

  function forgetRobotOfLonelyOwner() {
    if (isOwnerAlone) setIsBotAsked(false);
  }

  function toggleSibling(id: string) {
    if (chosenIds.includes(id)) {
      setChosenIds(chosenIds.filter((chosenId) => chosenId !== id));
      return;
    }
    forgetRobotOfLonelyOwner();
    setChosenIds([...chosenIds, id]);
  }

  function addGuest() {
    forgetRobotOfLonelyOwner();
    const taken = seats.filter((seat) => seat.kind !== 'bot');
    setGuests([...guests, { avatar: findFreeAvatar(taken), pawn: findFreePawn(taken) }]);
  }

  function removeGuest(removed: AvatarId) {
    setGuests(seats.filter((seat) => seat.kind === 'guest' && seat.avatar !== removed));
    addGuestButton.current?.focus();
  }

  function toggleRobot() {
    if (isOwnerAlone) setRobotHopCount(robotHopCount + 1);
    else setIsBotAsked(!isBotAsked);
  }

  function start() {
    if (hasStarted.current) return;
    hasStarted.current = true;
    onStart(seats, size);
  }

  return (
    <main class="screen setup-screen" data-box-style={owner.boxStyle}>
      <GameHeader title={title} focusTarget={focusTarget} isLeftoverTap={isLeftoverTap} onBack={onBack} />
      <div class="setup-body">
        <div class="setup-players">
          <ul class="seat-table" aria-label={TEXT.seatTable}>
            {Array.from({ length: MAX_SEATS }, (_, index) => {
              const seat = seats[index];
              if (!seat) return <li key={index} class="seat-place" aria-hidden="true" />;
              const name = seatName(seats, index, profiles);
              return (
                <li key={index} class="seat-place" data-taken>
                  {seat.kind === 'guest' ? (
                    <button
                      type="button"
                      class="seat-remove"
                      aria-label={`${TEXT.removeSeat} ${name}`}
                      onClick={tap(() => removeGuest(seat.avatar))}
                    >
                      <SeatPawn seat={seat} index={index} picture={seatPicture} />
                      <span class="seat-remove-badge">
                        <Icon name="close" />
                      </span>
                    </button>
                  ) : (
                    <span role="img" aria-label={name}>
                      <SeatPawn seat={seat} index={index} picture={seatPicture} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <div class="add-list">
            {siblings.map((sibling) => {
              const isChosen = chosenIds.includes(sibling.id);
              return (
                <ChildButton
                  key={sibling.id}
                  label={sibling.name}
                  pressed={isChosen}
                  disabled={!isChosen && isFull}
                  onPress={tap(() => toggleSibling(sibling.id))}
                >
                  <span class="avatar">
                    <Artwork kind="avatar" id={sibling.avatar} />
                  </span>
                  <span class="add-name">{sibling.name}</span>
                </ChildButton>
              );
            })}
            <ChildButton
              label={TEXT.addGuest}
              unavailable={isFull}
              buttonRef={addGuestButton}
              onPress={tap(addGuest)}
            >
              <Icon name="guest" />
              <span class="add-name">{TEXT.guest}</span>
            </ChildButton>
            {HAS_ROBOT[game] && (
              <ChildButton label={TEXT.robot} pressed={hasBot} disabled={!hasBot && isFull} onPress={tap(toggleRobot)}>
                <span key={robotHopCount} class="robot-face" data-hopping={robotHopCount > 0 ? true : undefined}>
                  <Icon name="robot" />
                </span>
                <span class="add-name">{TEXT.robot}</span>
              </ChildButton>
            )}
          </div>
        </div>
        <div class="setup-game">
          <div class="board-choice">
            {GAME_SIZES.map((option) => {
              const isLocked = !openSizes.includes(option);
              return (
                <ChildButton
                  key={option}
                  label={isLocked ? TEXT.lockedSize(sizeLabels[option]) : sizeLabels[option]}
                  pressed={option === size}
                  unavailable={isLocked}
                  onPress={tap(() => setSize(option))}
                >
                  {sizePicture(option)}
                  {isLocked && (
                    <span class="size-lock">
                      <Icon name="lock" />
                    </span>
                  )}
                </ChildButton>
              );
            })}
          </div>
          <ChildButton class="start-button" label={TEXT.startGame} onPress={tap(start)}>
            <Icon name="play" />
          </ChildButton>
        </div>
      </div>
    </main>
  );
}
