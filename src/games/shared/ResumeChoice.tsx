import { TEXT } from '../../content/text.it';
import type { BoxStyle, GameStates } from '../../data/model';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { GAMES, type PlayableGame } from '../registry';
import { GameHeader } from './GameHeader';
import './setup.css';

type ResumeChoiceProps<Game extends PlayableGame> = {
  game: Game;
  boxStyle: BoxStyle;
  saved: GameStates[Game];
  onResume(): void;
  onNew(): void;
  onBack(): void;
};

/**
 * Choice between the game left half way and a new one.
 */
export function ResumeChoice<Game extends PlayableGame>(props: ResumeChoiceProps<Game>) {
  const { game, boxStyle, saved, onResume, onNew, onBack } = props;
  const focusTarget = useViewFocus('resume');
  const isLeftoverTap = useTapSettle('resume');
  const definition = GAMES[game];

  function tap(action: () => void) {
    return () => {
      if (!isLeftoverTap()) action();
    };
  }

  return (
    <main class="screen resume-screen" data-box-style={boxStyle}>
      <GameHeader title={definition.title} focusTarget={focusTarget} isLeftoverTap={isLeftoverTap} onBack={onBack} />
      <div class="resume-choices">
        <ChildButton class="resume-picture" label={TEXT.resumeGame} onPress={tap(onResume)}>
          {definition.savedPicture(saved)}
          <span class="resume-badge">
            <Icon name="play" />
          </span>
        </ChildButton>
        <ChildButton class="resume-picture" label={TEXT.newGame} onPress={tap(onNew)}>
          {definition.sizePicture(saved.size)}
          <span class="resume-badge">
            <Icon name="plus" />
          </span>
        </ChildButton>
      </div>
    </main>
  );
}
