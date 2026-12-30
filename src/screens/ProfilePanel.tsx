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

type ProfilePanelProps = {
  profile: Profile;
  isLeftoverTap(): boolean;
  onExit(): void;
  onClose(): void;
  onOpenBackpack(): void;
  onOpenDrawer(): void;
};

/**
 * The child's side of the box: face, name, level, favourite items, which play a short animation, the way to the
 * backpack, from its button or an empty place, the way to the drawer, and the way out. A panel over the box, which takes
 * the focus when it appears and is closed with `onClose`. `onExit` is called at every press of the way out.
 */
export function ProfilePanel({
  profile,
  isLeftoverTap,
  onExit,
  onClose,
  onOpenBackpack,
  onOpenDrawer,
}: ProfilePanelProps) {
  const panel = useRef<HTMLElement>(null);

  useLayoutEffect(() => panel.current!.focus(), []);

  function openBackpack() {
    if (!isLeftoverTap()) onOpenBackpack();
  }

  function openDrawer() {
    if (!isLeftoverTap()) onOpenDrawer();
  }

  return (
    <aside ref={panel} class="profile-panel" aria-label={TEXT.myProfile} tabIndex={-1}>
      <div class="profile-body">
        <div class="profile-about">
          <div class="profile-who">
            <span class="avatar">
              <Artwork kind="avatar" id={profile.avatar} />
            </span>
            <p class="profile-name">{profile.name}</p>
            <ChildButton class="profile-close" label={TEXT.closeProfile} onPress={onClose}>
              <Icon name="close" />
            </ChildButton>
          </div>
          <LevelHeader stars={profile.stars} />
        </div>
        <div class="profile-collection">
          <h2 class="profile-heading">{TEXT.myFavourites}</h2>
          <div class="profile-favourites" {...backgroundAttributes(profile.background)}>
            {profile.slots.map((itemId, index) =>
              itemId ? (
                <FilledSlot key={itemId} itemId={itemId} isLeftoverTap={isLeftoverTap} />
              ) : (
                <button
                  key={index}
                  type="button"
                  class="slot slot-button"
                  aria-label={TEXT.emptySlotOpensBackpack}
                  onClick={openBackpack}
                >
                  <Icon name="plus" />
                </button>
              ),
            )}
          </div>
          <div class="panel-pair">
            <ChildButton label={TEXT.myBackpack} onPress={openBackpack}>
              <Artwork kind="sign" id="backpack" />
            </ChildButton>
            <ChildButton label={TEXT.myDrawer} onPress={openDrawer}>
              <Artwork kind="sign" id="drawer" />
            </ChildButton>
          </div>
        </div>
      </div>
      <ChildButton class="profile-exit" label={TEXT.leaveBox} onPress={onExit}>
        <Icon name="door" />
        {TEXT.leaveBox}
      </ChildButton>
    </aside>
  );
}
