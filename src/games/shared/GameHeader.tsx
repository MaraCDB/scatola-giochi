import type { RefCallback } from 'preact';
import { useRef } from 'preact/hooks';
import { TEXT } from '../../content/text.it';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import '../../screens/screens.css';

type GameHeaderProps = {
  title: string;
  focusTarget: RefCallback<HTMLElement>;
  isLeftoverTap(): boolean;
  isInert?: boolean;
  onBack(): void;
};

/**
 * Header of the screens that lead to a game: back, title and mute. `onBack` is called at most once.
 */
export function GameHeader({ title, focusTarget, isLeftoverTap, isInert, onBack }: GameHeaderProps) {
  const hasLeft = useRef(false);

  function back() {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    onBack();
  }

  return (
    <header class="screen-header" inert={isInert}>
      <ChildButton label={TEXT.back} onPress={back}>
        <Icon name="back" />
      </ChildButton>
      <h1 ref={focusTarget} class="screen-title" tabIndex={-1}>
        {title}
      </h1>
      <MuteButton isLeftoverTap={isLeftoverTap} />
    </header>
  );
}
