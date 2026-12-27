import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { TEXT } from '../content/text.it';
import type { GameId, Profile } from '../data/model';
import { Artwork } from '../ui/Artwork';
import { BoxFrame } from '../ui/BoxFrame';
import { MuteButton } from '../ui/MuteButton';
import { usePortrait } from '../ui/use-portrait';
import { useTapSettle } from '../ui/useTapSettle';
import { useViewFocus } from '../ui/useViewFocus';
import { GameShelf } from './GameShelf';
import { ProfilePanel } from './ProfilePanel';
import './screens.css';
import './box-screen.css';

type BoxScreenProps = {
  profile: Profile;
  games: readonly GameId[];
  isLeaving?: boolean;
  onLeave(): void;
  onPlay(game: GameId): void;
};

/**
 * The child's box, the home screen of a profile, with only the games inside. The profile stands beside it, or on a
 * portrait screen behind a tab that opens it over the box. `onLeave` is called at most once. While `isLeaving` it is
 * inert and the panel over the box is gone.
 */
export function BoxScreen({ profile, games, isLeaving, onLeave, onPlay }: BoxScreenProps) {
  const focusTarget = useViewFocus(profile.id);
  const isPortrait = usePortrait();
  const [isOpen, setIsOpen] = useState(false);
  const isPanelOpen = isPortrait && isOpen && !isLeaving;
  const isLeftoverTap = useTapSettle(`${profile.id}-${isPanelOpen}`);
  const tab = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    if (wasOpen.current && !isOpen) tab.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  function open() {
    if (!isLeftoverTap()) setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function play(game: GameId) {
    if (!isLeftoverTap()) onPlay(game);
  }

  return (
    <main
      class="screen box-screen"
      data-box-style={profile.boxStyle}
      data-portrait={isPortrait || undefined}
      inert={isLeaving}
      onKeyDown={(event) => {
        if (event.key === 'Escape') close();
      }}
    >
      <h1 ref={focusTarget} class="visually-hidden" tabIndex={-1}>
        {TEXT.boxOf(profile.name)}
      </h1>
      {(!isPortrait || isPanelOpen) && (
        <ProfilePanel
          profile={profile}
          isLeftoverTap={isLeftoverTap}
          onExit={onLeave}
          onClose={isPortrait ? close : undefined}
        />
      )}
      <div class="box-stage" inert={isPanelOpen}>
        {isPortrait && (
          <button
            ref={tab}
            type="button"
            class="profile-tab"
            aria-label={TEXT.myProfile}
            aria-expanded={isOpen}
            onClick={open}
          >
            <Artwork kind="avatar" id={profile.avatar} />
          </button>
        )}
        <MuteButton isLeftoverTap={isLeftoverTap} />
        <BoxFrame boxStyle={profile.boxStyle} frame={profile.frame} background={profile.background}>
          <GameShelf games={games} onPlay={play} />
        </BoxFrame>
      </div>
      {isPanelOpen && <div class="profile-shade" aria-hidden="true" onClick={close} />}
    </main>
  );
}
