import { useRef, useState } from 'preact/hooks';
import { ITEM_NAMES, TEXT } from '../content/text.it';
import type { ItemId, Profile } from '../data/model';
import { Artwork } from '../ui/Artwork';
import { BoxFrame } from '../ui/BoxFrame';
import { Icon } from '../ui/Icon';
import { MuteButton } from '../ui/MuteButton';
import { useTapSettle } from '../ui/useTapSettle';
import { useViewFocus } from '../ui/useViewFocus';
import './screens.css';
import './box-screen.css';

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

/**
 * The child's box, the home screen of a profile. Its items play a short animation and cannot be moved here.
 * The avatar leaves the box: `onLeave` is called at most once.
 */
export function BoxScreen({ profile, onLeave }: { profile: Profile; onLeave(): void }) {
  const focusTarget = useViewFocus(profile.id);
  const isLeftoverTap = useTapSettle(profile.id);
  const hasLeft = useRef(false);

  function leave() {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    onLeave();
  }

  return (
    <main class="screen box-screen" data-box-style={profile.boxStyle}>
      <BoxFrame boxStyle={profile.boxStyle} frame={profile.frame} background={profile.background}>
        <header class="box-header">
          <button type="button" class="avatar-button" aria-label={TEXT.leaveBox} onClick={leave}>
            <span class="avatar">
              <Artwork kind="avatar" id={profile.avatar} />
            </span>
            <span class="avatar-badge">
              <Icon name="back" />
            </span>
          </button>
          <h1 ref={focusTarget} class="box-title" tabIndex={-1}>
            {profile.name}
          </h1>
          <MuteButton isLeftoverTap={isLeftoverTap} />
        </header>
        <div class="box-slots">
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
      </BoxFrame>
    </main>
  );
}
