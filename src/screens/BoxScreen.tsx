import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { TEXT } from '../content/text.it';
import type { GameId, Profile } from '../data/model';
import { starProgress } from '../progress/levels';
import { Artwork } from '../ui/Artwork';
import { BoxFrame } from '../ui/BoxFrame';
import { ChildButton } from '../ui/ChildButton';
import { Icon } from '../ui/Icon';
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
  onOpenBackpack(): void;
  onOpenDrawer(): void;
};

/**
 * The child's box, the home screen of a profile, with only the games inside. The profile is behind a button that opens
 * it over the box. That button, the way out and the sound are a row above the box on a portrait screen, otherwise a
 * column beside it. `onLeave` is called at most once. While `isLeaving` it is inert and the panel over the box is gone.
 */
export function BoxScreen({
  profile,
  games,
  isLeaving,
  onLeave,
  onPlay,
  onOpenBackpack,
  onOpenDrawer,
}: BoxScreenProps) {
  const focusTarget = useViewFocus(profile.id);
  const isPortrait = usePortrait();
  const [isOpen, setIsOpen] = useState(false);
  const isPanelOpen = isOpen && !isLeaving;
  const isLeftoverTap = useTapSettle(`${profile.id}-${isPanelOpen}`);
  const profileButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const hasLeft = useRef(false);

  useLayoutEffect(() => {
    if (wasOpen.current && !isOpen) profileButton.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  function open() {
    if (!isLeftoverTap()) setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function leave() {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    onLeave();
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
      {isPanelOpen && (
        <ProfilePanel
          profile={profile}
          isLeftoverTap={isLeftoverTap}
          onExit={leave}
          onClose={close}
          onOpenBackpack={onOpenBackpack}
          onOpenDrawer={onOpenDrawer}
        />
      )}
      <div class="box-stage" inert={isPanelOpen}>
        <button
          ref={profileButton}
          type="button"
          class="profile-tab"
          aria-label={TEXT.myProfile}
          aria-expanded={isOpen}
          onClick={open}
        >
          <Artwork kind="avatar" id={profile.avatar} />
          <span class="level-badge">{starProgress(profile.stars).level}</span>
          <Icon name="forward" />
        </button>
        <ChildButton class="box-leave" label={TEXT.leaveBox} onPress={leave}>
          <Icon name="door" />
        </ChildButton>
        <MuteButton isLeftoverTap={isLeftoverTap} />
        <BoxFrame boxStyle={profile.boxStyle} frame={profile.frame} background={profile.background}>
          <GameShelf games={games} onPlay={play} />
        </BoxFrame>
      </div>
      {isPanelOpen && <div class="profile-shade" aria-hidden="true" onClick={close} />}
    </main>
  );
}
