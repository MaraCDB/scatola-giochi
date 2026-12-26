import { TEXT } from '../../content/text.it';
import type { BoxStyle, SnakesState } from '../../data/model';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { SnakesBoard } from '../snakes/SnakesBoard';
import { GameHeader } from './GameHeader';
import './setup.css';

type ResumeChoiceProps = {
  boxStyle: BoxStyle;
  saved: SnakesState;
  onResume(): void;
  onNew(): void;
  onBack(): void;
};

/**
 * Choice between the game left half way and a new one.
 */
export function ResumeChoice({ boxStyle, saved, onResume, onNew, onBack }: ResumeChoiceProps) {
  const focusTarget = useViewFocus('resume');
  const isLeftoverTap = useTapSettle('resume');

  function tap(action: () => void) {
    return () => {
      if (!isLeftoverTap()) action();
    };
  }

  return (
    <main class="screen resume-screen" data-box-style={boxStyle}>
      <GameHeader title={TEXT.snakesName} focusTarget={focusTarget} isLeftoverTap={isLeftoverTap} onBack={onBack} />
      <div class="resume-choices">
        <ChildButton class="resume-picture" label={TEXT.resumeGame} onPress={tap(onResume)}>
          <SnakesBoard size={saved.size} seats={saved.seats} positions={saved.positions} />
          <span class="resume-badge">
            <Icon name="play" />
          </span>
        </ChildButton>
        <ChildButton class="resume-picture" label={TEXT.newGame} onPress={tap(onNew)}>
          <SnakesBoard size={saved.size} />
          <span class="resume-badge">
            <Icon name="plus" />
          </span>
        </ChildButton>
      </div>
    </main>
  );
}
