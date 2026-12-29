import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { ITEM_NAMES, TEXT } from '../../content/text.it';
import type { Profile } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { backgroundAttributes, BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { BackgroundSample, FrameSample, PRIZE_TABS, PrizeShelf, ProfilePawn, type PrizeTab } from './PrizeShelf';
import '../screens.css';
import '../../games/shared/game-screen.css';
import './backpack.css';

type BackpackScreenProps = {
  profile: Profile;
  onChange(change: (profile: Profile) => Profile): void;
  onBack(): void;
};

/**
 * The child's backpack: the six favourite places and the prizes under six tabs, without any visible word.
 * `onChange` applies a choice to the saved profile. `onBack` is called at most once.
 */
export function BackpackScreen({ profile, onChange, onBack }: BackpackScreenProps) {
  const focusTarget = useViewFocus(profile.id);
  const isLeftoverTap = useTapSettle(profile.id);
  const [tab, setTab] = useState<PrizeTab>('item');
  const hasLeft = useRef(false);

  function back() {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    onBack();
  }

  function openTab(next: PrizeTab) {
    if (!isLeftoverTap()) setTab(next);
  }

  function choose(change: (profile: Profile) => Profile) {
    if (!isLeftoverTap()) onChange(change);
  }

  const tabPictures: Record<PrizeTab, ComponentChildren> = {
    box: (
      <span class="backpack-lid" data-lid={profile.boxStyle} aria-hidden="true">
        <span />
        <span />
      </span>
    ),
    item: <Artwork kind="item" id="die" />,
    frame: <FrameSample boxStyle={profile.boxStyle} frame={profile.frame === 'plain' ? 'rope' : profile.frame} />,
    background: <BackgroundSample background={profile.background} />,
    avatar: <Artwork kind="avatar" id={profile.avatar} />,
    pawn: <ProfilePawn profile={profile} pawn={profile.pawn} />,
  };

  return (
    <main class="screen game-screen backpack" data-box-style={profile.boxStyle}>
      <BoxFrame boxStyle={profile.boxStyle} frame={profile.frame} background="plain">
        <ChildButton class="game-home" label={TEXT.back} onPress={back}>
          <Icon name="back" />
        </ChildButton>
        <h1 ref={focusTarget} class="backpack-title" aria-label={TEXT.myBackpack} tabIndex={-1}>
          <Artwork kind="sign" id="backpack" />
        </h1>
        <MuteButton isLeftoverTap={isLeftoverTap} />
        <div class="backpack-body">
          <div class="backpack-mine">
            <span class="backpack-picture">
              <Artwork kind="sign" id="backpack" />
            </span>
            <div class="backpack-slots" {...backgroundAttributes(profile.background)}>
              {profile.slots.map((itemId, index) => (
                <div key={index} class="slot" role="img" aria-label={itemId ? ITEM_NAMES[itemId] : TEXT.emptySlot}>
                  {itemId ? <Artwork kind="item" id={itemId} /> : <Icon name="plus" />}
                </div>
              ))}
            </div>
          </div>
          <div class="backpack-tabs">
            {PRIZE_TABS.map((name) => (
              <button
                key={name}
                type="button"
                class="backpack-tab"
                aria-label={TEXT.prizeTabs[name]}
                aria-pressed={tab === name}
                onClick={() => openTab(name)}
              >
                {tabPictures[name]}
              </button>
            ))}
          </div>
          <PrizeShelf key={tab} profile={profile} tab={tab} onChange={choose} />
        </div>
      </BoxFrame>
    </main>
  );
}
