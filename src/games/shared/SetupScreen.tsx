import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { TEXT } from '../../content/text.it';
import { GAME_SIZES, MAX_SEATS, type GameId, type GameSize, type Profile, type Seat } from '../../data/model';
import { sizeLevel, unlocked } from '../../progress/unlocks';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { GAMES } from '../registry';
import { GameHeader } from './GameHeader';
import { SeatChooser } from './SeatChooser';
import { SeatPawn } from './SeatPawn';
import { buildSeats, HAS_ROBOT, seatName, type AddedPlayer } from './seats';
import '../../ui/level-header.css';
import './game-screen.css';
import './setup.css';

type SetupScreenProps = {
  game: GameId;
  owner: Profile;
  siblings: readonly Profile[];
  onStart(seats: Seat[], size: GameSize): void;
  onBack(): void;
};

const PICTURE_GROWTH: Readonly<Record<GameSize, number>> = { small: 0.76, medium: 0.88, large: 1 };

/**
 * Choice of players and size for a new game. `onStart` is called at most once.
 */
export function SetupScreen({ game, owner, siblings, onStart, onBack }: SetupScreenProps) {
  const [added, setAdded] = useState<AddedPlayer[]>([]);
  const [isChoosing, setIsChoosing] = useState(false);
  const [size, setSize] = useState<GameSize>('small');
  const focusTarget = useViewFocus('setup');
  const isLeftoverTap = useTapSettle(`${isChoosing}-${added.length}`);
  const hasStarted = useRef(false);
  const isSeatFocusDue = useRef(false);
  const screenElement = useRef<HTMLElement>(null);
  const playersQuestionId = useId();
  const { title, sizeQuestion, sizeLabels, sizePicture, seatPicture } = GAMES[game];
  const openSizes = unlocked(owner).sizes[game];
  const profiles = [owner, ...siblings];

  const players = added.flatMap<AddedPlayer>((player) => {
    if (player.kind !== 'profile') return [player];
    const profile = siblings.find((sibling) => sibling.id === player.profile.id);
    return profile ? [{ kind: 'profile', profile }] : [];
  });
  const seats = buildSeats(game, owner, players);

  useLayoutEffect(() => {
    if (!isSeatFocusDue.current) return;
    isSeatFocusDue.current = false;
    screenElement.current!.querySelector<HTMLElement>('.seat-free, .play-button')!.focus();
  });

  function tap(action: () => void) {
    return () => {
      if (!isLeftoverTap()) action();
    };
  }

  function closeChooser() {
    isSeatFocusDue.current = true;
    setIsChoosing(false);
  }

  function addPlayer(player: AddedPlayer) {
    const seated: AddedPlayer[] = HAS_ROBOT[game] && players.length === 0 ? [{ kind: 'bot' }] : players;
    setAdded([...seated, player]);
    closeChooser();
  }

  function removeSeat(index: number) {
    isSeatFocusDue.current = true;
    setAdded(
      players.flatMap<AddedPlayer>((player, place) => {
        if (place === index - 1) return [];
        return [player.kind === 'guest' ? { kind: 'guest', look: seats[place + 1] } : player];
      }),
    );
  }

  function start() {
    if (hasStarted.current) return;
    hasStarted.current = true;
    onStart(seats, size);
  }

  return (
    <main ref={screenElement} class="screen game-screen setup-screen" data-box-style={owner.boxStyle}>
      <BoxFrame boxStyle={owner.boxStyle} frame="plain" background="plain">
        <GameHeader
          title={title}
          focusTarget={focusTarget}
          isLeftoverTap={isLeftoverTap}
          isInert={isChoosing}
          onBack={onBack}
        />
        <div class="setup-body" inert={isChoosing}>
          <section class="setup-panel">
            <h2 id={playersQuestionId} class="panel-question">
              {TEXT.playersQuestion}
            </h2>
            <ul class="seat-table" aria-labelledby={playersQuestionId}>
              {Array.from({ length: MAX_SEATS }, (_, index) => {
                const seat = seats[index];
                if (!seat) {
                  return (
                    <li key={index}>
                      <button
                        type="button"
                        class="seat seat-free"
                        aria-label={TEXT.addPlayer}
                        onClick={tap(() => setIsChoosing(true))}
                      >
                        <Icon name="plus" />
                      </button>
                    </li>
                  );
                }
                const name = seatName(seats, index, profiles);
                const pawn = <SeatPawn seat={seat} index={index} picture={seatPicture} />;
                const isLoneRobot = seat.kind === 'bot' && seats.length === 2;
                return (
                  <li key={index}>
                    {index === 0 || isLoneRobot ? (
                      <span class="seat">{pawn}</span>
                    ) : (
                      <button
                        type="button"
                        class="seat"
                        aria-label={`${TEXT.removeSeat} ${name}`}
                        onClick={tap(() => removeSeat(index))}
                      >
                        {pawn}
                        <span class="seat-out">
                          <Icon name="close" />
                        </span>
                      </button>
                    )}
                    <span class="seat-name">{name}</span>
                  </li>
                );
              })}
            </ul>
          </section>
          <section class="setup-panel">
            <h2 class="panel-question">{sizeQuestion}</h2>
            <div class="size-choice">
              {GAME_SIZES.map((option) => {
                const isLocked = !openSizes.includes(option);
                return (
                  <div key={option} class="size-option" style={{ '--growth': PICTURE_GROWTH[option] }}>
                    <ChildButton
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
                    <span class="size-name">
                      {isLocked ? (
                        <>
                          {TEXT.level}
                          <span class="level-badge">{sizeLevel(game, option)}</span>
                        </>
                      ) : (
                        sizeLabels[option]
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
          <button type="button" class="play-button" onClick={tap(start)}>
            <span class="play-circle">
              <Icon name="play" />
            </span>
            <span class="play-word">{TEXT.startGame}</span>
          </button>
        </div>
      </BoxFrame>
      {isChoosing && (
        <SeatChooser
          game={game}
          siblings={siblings.filter((sibling) =>
            seats.every((seat) => seat.kind !== 'profile' || seat.profileId !== sibling.id),
          )}
          seats={seats}
          isLeftoverTap={isLeftoverTap}
          onChoose={addPlayer}
          onClose={closeChooser}
        />
      )}
    </main>
  );
}
