import type { ComponentChildren, RefCallback } from 'preact';
import { TEXT } from '../../content/text.it';
import type { BoxStyle } from '../../data/model';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import '../../screens/screens.css';
import './game.css';
import './game-screen.css';

type GameFrameProps = {
  boxStyle: BoxStyle;
  title: string;
  focusTarget: RefCallback<HTMLElement>;
  message: string;
  onLeave(): void;
  isLeftoverTap(): boolean;
  hasHome?: boolean;
  party: ComponentChildren;
  children: ComponentChildren;
};

/**
 * Screen of a game: its title and live `message` for screen readers, and the still borders of the box around it,
 * with the home button, unless `hasHome` is false, and the mute button. A `party` is shown instead of all of it.
 */
export function GameFrame(props: GameFrameProps) {
  const { boxStyle, title, focusTarget, message, onLeave, isLeftoverTap, hasHome = true, party, children } = props;

  if (party) return <>{party}</>;
  return (
    <main class="screen game-screen" data-box-style={boxStyle}>
      <h1 ref={focusTarget} class="visually-hidden" tabIndex={-1}>
        {title}
      </h1>
      <p class="visually-hidden" aria-live="polite">
        {message}
      </p>
      <BoxFrame boxStyle={boxStyle} frame="plain" background="plain">
        {hasHome && (
          <ChildButton class="game-home" label={TEXT.backToBox} onPress={onLeave}>
            <Icon name="home" />
          </ChildButton>
        )}
        {children}
        <MuteButton isLeftoverTap={isLeftoverTap} />
      </BoxFrame>
    </main>
  );
}
