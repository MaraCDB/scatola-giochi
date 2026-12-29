import { REWARDS, STARTING_REWARDS, type Reward } from '../content/rewards';
import {
  BOX_STYLES,
  type AvatarId,
  type BackgroundId,
  type BoxStyle,
  type FrameId,
  type GameId,
  type GameSize,
  type ItemId,
  type PawnId,
  type Profile,
  type SheetId,
} from '../data/model';
import { starProgress } from './levels';

type RewardId<Kind extends Reward['kind']> = Extract<Reward, { kind: Kind }>['id'];

export interface Unlocked {
  items: ItemId[];
  avatars: AvatarId[];
  pawns: PawnId[];
  frames: FrameId[];
  backgrounds: BackgroundId[];
  boxStyles: BoxStyle[];
  sheets: SheetId[];
  sizes: Record<GameId, GameSize[]>;
}

/**
 * Level that opens a size of a game, or `undefined` for a size open from the start.
 */
export function sizeLevel(game: GameId, size: GameSize): number | undefined {
  const opening = Object.entries(REWARDS).find(([, rewards]) =>
    rewards.some((reward) => reward.kind === 'size' && reward.game === game && reward.id === size),
  );
  return opening && Number(opening[0]);
}

/**
 * Everything a profile can use: the first prizes and those of every level reached. The second box style counts once
 * chosen, and the third one only after that choice.
 */
export function unlocked(profile: Profile): Unlocked {
  const { level } = starProgress(profile.stars);
  const owned = [
    ...STARTING_REWARDS,
    ...Object.entries(REWARDS).flatMap(([at, rewards]) => (Number(at) <= level ? rewards : [])),
  ];
  const idsOf = <Kind extends Reward['kind']>(kind: Kind) =>
    owned.flatMap<RewardId<Kind>>((reward) => (reward.kind === kind ? [reward.id as RewardId<Kind>] : []));
  const sizesOf = (game: GameId) =>
    owned.flatMap((reward) => (reward.kind === 'size' && reward.game === game ? [reward.id] : []));
  const chosenStyles =
    profile.secondStyle === null ? [profile.startStyle] : [profile.startStyle, profile.secondStyle];
  const hasThirdStyle = profile.secondStyle !== null && idsOf('boxStyle').includes('third');

  return {
    items: idsOf('item'),
    avatars: idsOf('avatar'),
    pawns: idsOf('pawn'),
    frames: idsOf('frame'),
    backgrounds: idsOf('background'),
    boxStyles: hasThirdStyle
      ? [...chosenStyles, ...BOX_STYLES.filter((style) => !chosenStyles.includes(style))]
      : chosenStyles,
    sheets: idsOf('sheet'),
    sizes: { snakes: sizesOf('snakes'), goose: sizesOf('goose'), memory: sizesOf('memory') },
  };
}
