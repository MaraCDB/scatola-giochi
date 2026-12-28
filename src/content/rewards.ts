import {
  PAWN_FIGURES,
  type AvatarId,
  type BackgroundId,
  type FrameId,
  type GameId,
  type GameSize,
  type ItemId,
  type PawnId,
  type SheetId,
} from '../data/model';

export const GAME_STARS: Readonly<Record<GameId, Readonly<Record<GameSize, number>>>> = {
  memory: { small: 1, medium: 2, large: 3 },
  snakes: { small: 2, medium: 3, large: 4 },
  goose: { small: 1, medium: 2, large: 3 },
};

export type Reward =
  | { kind: 'item'; id: ItemId }
  | { kind: 'avatar'; id: AvatarId }
  | { kind: 'pawn'; id: PawnId }
  | { kind: 'frame'; id: FrameId }
  | { kind: 'background'; id: BackgroundId }
  | { kind: 'sheet'; id: SheetId }
  | { kind: 'size'; game: GameId; id: GameSize }
  | { kind: 'boxStyle'; id: 'second' | 'third' };

/**
 * Name of a reward in the celebrated ones of a profile, for example `item:cat` or `size:memory:medium`.
 */
export function rewardKey(reward: Reward): string {
  return reward.kind === 'size' ? `size:${reward.game}:${reward.id}` : `${reward.kind}:${reward.id}`;
}

export const STARTING_REWARDS: readonly Reward[] = [
  { kind: 'item', id: 'die' },
  { kind: 'avatar', id: 'cat' },
  { kind: 'avatar', id: 'cow' },
  { kind: 'pawn', id: 'wood-cat' },
  { kind: 'pawn', id: 'wood-cow' },
  { kind: 'frame', id: 'plain' },
  { kind: 'background', id: 'plain' },
  { kind: 'size', game: 'memory', id: 'small' },
  { kind: 'size', game: 'snakes', id: 'small' },
  { kind: 'size', game: 'goose', id: 'small' },
];

const FIRST_SILVER_PAWN_LEVEL = 13;

const SILVER_PAWN_REWARDS: Readonly<Record<number, readonly Reward[]>> = Object.fromEntries(
  PAWN_FIGURES.map((figure, index) => [FIRST_SILVER_PAWN_LEVEL + index, [{ kind: 'pawn', id: `silver-${figure}` }]]),
);

export const REWARDS: Readonly<Record<number, readonly Reward[]>> = {
  2: [
    { kind: 'item', id: 'cat' },
    { kind: 'sheet', id: 'coloring-1' },
    { kind: 'pawn', id: 'wood-car' },
  ],
  3: [
    { kind: 'item', id: 'yarn' },
    { kind: 'size', game: 'memory', id: 'medium' },
    { kind: 'frame', id: 'rope' },
  ],
  4: [
    { kind: 'item', id: 'cow' },
    { kind: 'sheet', id: 'recipe-1' },
    { kind: 'background', id: 'meadow' },
    { kind: 'pawn', id: 'wood-hen' },
  ],
  5: [
    { kind: 'item', id: 'dragon' },
    { kind: 'size', game: 'snakes', id: 'medium' },
    { kind: 'size', game: 'goose', id: 'medium' },
    { kind: 'sheet', id: 'craft-1' },
  ],
  6: [
    { kind: 'item', id: 'crown' },
    { kind: 'boxStyle', id: 'second' },
    { kind: 'sheet', id: 'together-1' },
    { kind: 'pawn', id: 'wood-rocket' },
  ],
  7: [
    { kind: 'item', id: 'rocket' },
    { kind: 'sheet', id: 'coloring-2' },
    { kind: 'avatar', id: 'dragon' },
  ],
  8: [
    { kind: 'item', id: 'fish' },
    { kind: 'size', game: 'memory', id: 'large' },
    { kind: 'frame', id: 'dots' },
    { kind: 'pawn', id: 'wood-rabbit' },
  ],
  9: [
    { kind: 'item', id: 'car' },
    { kind: 'sheet', id: 'recipe-2' },
    { kind: 'background', id: 'night' },
  ],
  10: [
    { kind: 'item', id: 'hen' },
    { kind: 'size', game: 'snakes', id: 'large' },
    { kind: 'size', game: 'goose', id: 'large' },
    { kind: 'sheet', id: 'craft-2' },
    { kind: 'pawn', id: 'wood-castle' },
  ],
  11: [
    { kind: 'item', id: 'castle' },
    { kind: 'boxStyle', id: 'third' },
    { kind: 'avatar', id: 'rabbit' },
  ],
  12: [
    { kind: 'item', id: 'rainbow' },
    { kind: 'sheet', id: 'together-2' },
    { kind: 'pawn', id: 'wood-dragon' },
  ],
  ...SILVER_PAWN_REWARDS,
};
