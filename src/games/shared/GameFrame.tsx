import type { ComponentChildren } from 'preact';
import { TEXT } from '../../content/text.it';
import type { BoxStyle } from '../../data/model';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import './game.css';

type GameFrameProps = {
  boxStyle: BoxStyle;
  onLeave(): void;
  isLeftoverTap(): boolean;
  hasHome?: boolean;
  children: ComponentChildren;
};

/**
 * Still borders of the box around a game, with the home button, unless `hasHome` is false, and the mute button.
 */
export function GameFrame({ boxStyle, onLeave, isLeftoverTap, hasHome = true, children }: GameFrameProps) {
  return (
    <BoxFrame boxStyle={boxStyle} frame="plain" background="plain">
      {hasHome && (
        <ChildButton class="game-home" label={TEXT.backToBox} onPress={onLeave}>
          <Icon name="home" />
        </ChildButton>
      )}
      {children}
      <MuteButton isLeftoverTap={isLeftoverTap} />
    </BoxFrame>
  );
}
