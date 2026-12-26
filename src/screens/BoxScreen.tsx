import { useRef, useState } from 'preact/hooks';
import { ITEM_NAMES, TEXT } from '../content/text.it';
import type { GameId, ItemId, Profile } from '../data/model';
import { MemoryPicture } from '../games/memory/MemoryPicture';
import { SnakesBoard } from '../games/snakes/SnakesBoard';
import { Artwork } from '../ui/Artwork';
import { BoxFrame } from '../ui/BoxFrame';
import { ChildButton } from '../ui/ChildButton';
import { Icon } from '../ui/Icon';
import { LevelHeader } from '../ui/LevelHeader';
import { MuteButton } from '../ui/MuteButton';
import { useTapSettle } from '../ui/useTapSettle';
import { useViewFocus } from '../ui/useViewFocus';
import './screens.css';
import './box-screen.css';

const MEMORY_BUTTON_CARDS: (ItemId | null)[] = [null, 'cat', null, null, null, null];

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

type BoxScreenProps = { profile: Profile; onLeave(): void; onPlay(game: GameId): void };

/**
 * The child's box, the home screen of a profile. Its items play a short animation and cannot be moved here.
 * The avatar leaves the box: `onLeave` is called at most once.
 */
export function BoxScreen({ profile, onLeave, onPlay }: BoxScreenProps) {
  const focusTarget = useViewFocus(profile.id);
  const isLeftoverTap = useTapSettle(profile.id);
  const hasLeft = useRef(false);

  function leave() {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    onLeave();
  }

  function play(game: GameId) {
    if (!isLeftoverTap()) onPlay(game);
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
          <div class="box-identity">
            <h1 ref={focusTarget} class="box-title" tabIndex={-1}>
              {profile.name}
            </h1>
            <LevelHeader stars={profile.stars} />
          </div>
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
        <div class="box-games">
          <ChildButton class="game-button" label={TEXT.snakesName} onPress={() => play('snakes')}>
            <SnakesBoard size="small" />
          </ChildButton>
          <ChildButton class="game-button" label={TEXT.memoryName} onPress={() => play('memory')}>
            <MemoryPicture size="small" cards={MEMORY_BUTTON_CARDS} />
          </ChildButton>
        </div>
      </BoxFrame>
    </main>
  );
}
