import type { ComponentChildren } from 'preact';
import { AVATAR_NAMES, BACKGROUND_NAMES, FRAME_NAMES, ITEM_NAMES, pawnName, STYLE_NAMES } from '../../content/text.it';
import {
  AVATAR_IDS,
  BACKGROUND_IDS,
  BOX_STYLES,
  FRAME_IDS,
  ITEM_IDS,
  PAWN_IDS,
  type BackgroundId,
  type BoxStyle,
  type FrameId,
  type ItemId,
  type PawnId,
  type Profile,
} from '../../data/model';
import { SeatPawn } from '../../games/shared/SeatPawn';
import { boxStyleLevel, chooseBoxStyle, prizeLevel, unlocked } from '../../progress/unlocks';
import { Artwork } from '../../ui/Artwork';
import { backgroundAttributes, BoxFrame } from '../../ui/BoxFrame';
import { Heart } from './Heart';
import { PrizeButton } from './PrizeButton';

export const PRIZE_TABS = ['box', 'item', 'frame', 'background', 'avatar', 'pawn'] as const;

export type PrizeTab = (typeof PRIZE_TABS)[number];

/**
 * Small empty box that shows a frame in the style of a box. Decorative.
 */
export function FrameSample({ boxStyle, frame }: { boxStyle: BoxStyle; frame: FrameId }) {
  return (
    <span class="sample frame-sample" aria-hidden="true">
      <BoxFrame boxStyle={boxStyle} frame={frame} background="plain">
        <span class="sample-inside" />
      </BoxFrame>
    </span>
  );
}

/**
 * One empty place that shows a background. Decorative.
 */
export function BackgroundSample({ background }: { background: BackgroundId }) {
  return (
    <span class="sample background-sample" aria-hidden="true" {...backgroundAttributes(background)}>
      <span class="slot" />
    </span>
  );
}

function BoxSample({ boxStyle }: { boxStyle: BoxStyle }) {
  return (
    <span class="sample box-sample" aria-hidden="true">
      <BoxFrame boxStyle={boxStyle} frame="plain" background="plain">
        <span class="slot">
          <Artwork kind="item" id="die" />
        </span>
        <span class="slot">
          <Artwork kind="item" id="cat" />
        </span>
      </BoxFrame>
    </span>
  );
}

/**
 * The pawn of the given kind as it stands on the board for this child. Decorative.
 */
export function ProfilePawn({ profile, pawn }: { profile: Profile; pawn: PawnId }) {
  const seat = { kind: 'profile' as const, profileId: profile.id, avatar: profile.avatar, pawn };
  return <SeatPawn seat={seat} index={0} picture="pawn" />;
}

type PrizeShelfProps = {
  profile: Profile;
  tab: PrizeTab;
  waiting: ItemId | null;
  onChange(change: (profile: Profile) => Profile): void;
  onPressItem(item: ItemId): void;
};

/**
 * Every prize of one kind, won or not: a won one is used at once, the others say at which level they are won. A won item gives
 * or takes its heart, and is marked while `waiting` for a place.
 */
export function PrizeShelf({ profile, tab, waiting, onChange, onPressItem }: PrizeShelfProps) {
  const owned = unlocked(profile);

  function choices<Kind extends 'avatar' | 'pawn' | 'frame' | 'background'>(
    kind: Kind,
    ids: readonly Profile[Kind][],
    ownedIds: readonly Profile[Kind][],
    nameOf: (id: Profile[Kind]) => string,
    picture: (id: Profile[Kind], isLocked: boolean) => ComponentChildren,
  ) {
    return ids.map((id) => {
      const level = ownedIds.includes(id) ? undefined : prizeLevel(kind, id);
      return (
        <PrizeButton
          key={id}
          label={nameOf(id)}
          pressed={profile[kind] === id}
          level={level}
          onPress={() => onChange((current) => ({ ...current, [kind]: id }))}
        >
          {picture(id, level !== undefined)}
        </PrizeButton>
      );
    });
  }

  const shelves: Record<PrizeTab, () => ComponentChildren> = {
    box: () =>
      BOX_STYLES.map((boxStyle) => (
        <PrizeButton
          key={boxStyle}
          label={STYLE_NAMES[boxStyle]}
          pressed={profile.boxStyle === boxStyle}
          level={boxStyleLevel(profile, boxStyle)}
          onPress={() => onChange((current) => chooseBoxStyle(current, boxStyle))}
        >
          <BoxSample boxStyle={boxStyle} />
        </PrizeButton>
      )),
    item: () =>
      ITEM_IDS.map((id) => {
        const level = owned.items.includes(id) ? undefined : prizeLevel('item', id);
        const isFavourite = profile.slots.includes(id);
        return (
          <PrizeButton
            key={id}
            label={ITEM_NAMES[id]}
            pressed={level === undefined ? isFavourite : undefined}
            waiting={waiting === id}
            level={level}
            badge={<Heart full={isFavourite} />}
            onPress={() => onPressItem(id)}
          >
            <Artwork kind="item" id={id} silhouette={level !== undefined} />
          </PrizeButton>
        );
      }),
    frame: () =>
      choices(
        'frame',
        FRAME_IDS,
        owned.frames,
        (id) => FRAME_NAMES[id],
        (id) => <FrameSample boxStyle={profile.boxStyle} frame={id} />,
      ),
    background: () =>
      choices(
        'background',
        BACKGROUND_IDS,
        owned.backgrounds,
        (id) => BACKGROUND_NAMES[id],
        (id) => <BackgroundSample background={id} />,
      ),
    avatar: () =>
      choices(
        'avatar',
        AVATAR_IDS,
        owned.avatars,
        (id) => AVATAR_NAMES[id],
        (id, isLocked) => <Artwork kind="avatar" id={id} silhouette={isLocked} />,
      ),
    pawn: () =>
      choices('pawn', PAWN_IDS, owned.pawns, pawnName, (id, isLocked) =>
        isLocked ? <Artwork kind="pawn" id={id} silhouette /> : <ProfilePawn profile={profile} pawn={id} />,
      ),
  };

  return (
    <div class="backpack-shelf">
      <div class="backpack-prizes" data-tab={tab}>
        {shelves[tab]()}
      </div>
    </div>
  );
}
