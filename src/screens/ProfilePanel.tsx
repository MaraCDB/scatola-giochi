import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ITEM_NAMES, TEXT } from '../content/text.it';
import type { ItemId, Profile } from '../data/model';
import { Artwork } from '../ui/Artwork';
import { backgroundAttributes } from '../ui/BoxFrame';
import { ChildButton } from '../ui/ChildButton';
import { Icon } from '../ui/Icon';
import { LevelHeader } from '../ui/LevelHeader';
import './profile-panel.css';

function FilledSlot({ itemId, isLeftoverTap }: { itemId: ItemId; isLeftoverTap(): boolean }) {
  const [playCount, setPlayCount] = useState(0);

  function play() {
    if (!isLeftoverTap()) setPlayCount((count) => count + 1);
  }

  return (
    <button
      type="button"
      class="slot slot-button"
      aria-label={ITEM_NAMES[itemId]}
      data-playing={playCount > 0 ? true : undefined}
      onClick={play}
    >
      <Artwork key={playCount} kind="item" id={itemId} />
    </button>
  );
}

type ProfilePanelProps = { profile: Profile; isLeftoverTap(): boolean; onExit(): void; onClose?(): void };

/**
 * The child's side of the box: face, name, level, favourite items, which play a short animation, and the way out.
 * With `onClose` it is a panel over the box, which takes the focus and can be closed; without it, a column beside the
 * box. `onExit` is called at most once.
 */
export function ProfilePanel({ profile, isLeftoverTap, onExit, onClose }: ProfilePanelProps) {
  const panel = useRef<HTMLElement>(null);
  const hasExited = useRef(false);
  const isOverlay = onClose !== undefined;
  const wasOverlay = useRef(false);

  useLayoutEffect(() => {
    if (isOverlay || wasOverlay.current) panel.current!.focus();
    wasOverlay.current = isOverlay;
  }, [isOverlay]);

  function exit() {
    if (hasExited.current || isLeftoverTap()) return;
    hasExited.current = true;
    onExit();
  }

  return (
    <aside
      ref={panel}
      class="profile-panel"
      data-overlay={isOverlay || undefined}
      aria-label={TEXT.myProfile}
      tabIndex={-1}
    >
      <div class="profile-body">
        <div class="profile-who">
          <span class="avatar">
            <Artwork kind="avatar" id={profile.avatar} />
          </span>
          <p class="profile-name">{profile.name}</p>
          {onClose && (
            <ChildButton class="profile-close" label={TEXT.closeProfile} onPress={onClose}>
              <Icon name="close" />
            </ChildButton>
          )}
        </div>
        <LevelHeader stars={profile.stars} />
        <h2 class="profile-heading">{TEXT.myFavourites}</h2>
        <div class="profile-favourites" {...backgroundAttributes(profile.background)}>
          {profile.slots.map((itemId, index) =>
            itemId ? (
              <FilledSlot key={itemId} itemId={itemId} isLeftoverTap={isLeftoverTap} />
            ) : (
              <div key={index} class="slot" role="img" aria-label={TEXT.emptySlot}>
                <Icon name="plus" />
              </div>
            ),
          )}
        </div>
      </div>
      <ChildButton class="profile-exit" label={TEXT.leaveBox} onPress={exit}>
        <Icon name="back" />
        {TEXT.leaveBox}
      </ChildButton>
    </aside>
  );
}
