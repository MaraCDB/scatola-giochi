import { TEXT } from '../../content/text.it';
import type { BoxStyle, GameId, GameStates } from '../../data/model';
import { useAppData } from '../../data/store-context';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { GAMES } from '../registry';
import { GameHeader } from './GameHeader';
import { SeatPawn } from './SeatPawn';
import { seatName } from './seats';
import './game-screen.css';
import './setup.css';

type ResumeChoiceProps<Game extends GameId> = {
  game: Game;
  boxStyle: BoxStyle;
  saved: GameStates[Game];
  onResume(): void;
  onNew(): void;
  onBack(): void;
};

/**
 * Choice between the game left half way, shown with its players, and a new one.
 */
export function ResumeChoice<Game extends GameId>(props: ResumeChoiceProps<Game>) {
  const { game, boxStyle, saved, onResume, onNew, onBack } = props;
  const { profiles } = useAppData();
  const focusTarget = useViewFocus('resume');
  const isLeftoverTap = useTapSettle('resume');
  const definition = GAMES[game];
  const { seats } = saved;

  function tap(action: () => void) {
    return () => {
      if (!isLeftoverTap()) action();
    };
  }

  return (
    <main class="screen game-screen setup-screen" data-box-style={boxStyle}>
      <BoxFrame boxStyle={boxStyle} frame="plain" background="plain">
        <GameHeader title={definition.title} focusTarget={focusTarget} isLeftoverTap={isLeftoverTap} onBack={onBack} />
        <div class="setup-body resume-body">
          <button type="button" class="setup-panel saved-card" aria-label={TEXT.resumeGame} onClick={tap(onResume)}>
            {definition.savedPicture(saved)}
            <span class="saved-side">
              <span class="saved-players">
                {seats.map((seat, index) => (
                  <span key={index} class="saved-player">
                    <SeatPawn seat={seat} index={index} picture={definition.seatPicture} />
                    <span class="seat-name">{seatName(seats, index, profiles)}</span>
                  </span>
                ))}
              </span>
              <span class="play-button">
                <span class="play-circle">
                  <Icon name="play" />
                </span>
                <span class="play-word">{TEXT.resumeGame}</span>
              </span>
            </span>
          </button>
          <ChildButton class="new-game-button" label={TEXT.newGame} onPress={tap(onNew)}>
            <Icon name="replay" />
            <span>{TEXT.newGame}</span>
          </ChildButton>
        </div>
      </BoxFrame>
    </main>
  );
}
