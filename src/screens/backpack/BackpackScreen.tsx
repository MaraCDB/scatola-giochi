import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { TEXT } from '../../content/text.it';
import type { ItemId, Profile, Slots } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { BoxFrame } from '../../ui/BoxFrame';
import { ChildButton } from '../../ui/ChildButton';
import { Icon } from '../../ui/Icon';
import { MuteButton } from '../../ui/MuteButton';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { BackgroundSample, FrameSample, PRIZE_TABS, PrizeShelf, ProfilePawn, type PrizeTab } from './PrizeShelf';
import { SlotGrid } from './SlotGrid';
import { swapSlots } from './slots';
import { useFavourites } from './use-favourites';
import '../screens.css';
import '../../games/shared/game-screen.css';
import './backpack.css';

const CHOICE_SELECTOR = '.backpack-slots > .slot, [data-tab="item"] > .prize:not([aria-disabled])';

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
  const favourites = useFavourites(profile.slots, changeSlots, () => setTab('item'));

  function changeSlots(change: (slots: Slots) => Slots) {
    onChange((current) => ({ ...current, slots: change(current.slots) }));
  }

  function dropSlot(from: number, to: number) {
    changeSlots((current) => swapSlots(current, from, to));
    favourites.cancel();
  }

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

  function pressItem(item: ItemId) {
    if (!isLeftoverTap()) favourites.tapItem(item);
  }

  function pressSlot(index: number) {
    if (!isLeftoverTap()) favourites.tapSlot(index);
  }

  function cancelOnOtherTap(event: MouseEvent) {
    if (!(event.target as Element).closest(CHOICE_SELECTOR)) favourites.cancel();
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
    <main
      class="screen game-screen backpack"
      data-box-style={profile.boxStyle}
      onClick={cancelOnOtherTap}
    >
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
            <SlotGrid
              slots={profile.slots}
              background={profile.background}
              held={favourites.held}
              isWaiting={favourites.waiting !== null}
              onPress={pressSlot}
              onDragStart={favourites.cancel}
              onDrop={dropSlot}
            />
            <p class="visually-hidden" role="status">
              {favourites.waiting && TEXT.slotsFull}
            </p>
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
          <PrizeShelf
            key={tab}
            profile={profile}
            tab={tab}
            waiting={favourites.waiting}
            onChange={choose}
            onPressItem={pressItem}
          />
        </div>
      </BoxFrame>
    </main>
  );
}
