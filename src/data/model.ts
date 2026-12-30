export const BOX_STYLES = ['tin', 'cardboard', 'print'] as const;
export const ITEM_IDS = ['die', 'cat', 'yarn', 'cow', 'dragon', 'crown', 'rocket', 'fish', 'car', 'hen', 'castle', 'rainbow'] as const;
export const AVATAR_IDS = ['cat', 'cow', 'dragon', 'rabbit'] as const;
export const PAWN_FIGURES = ['cat', 'cow', 'car', 'hen', 'rocket', 'rabbit', 'castle', 'dragon'] as const;
export const FRAME_IDS = ['plain', 'rope', 'dots'] as const;
export const BACKGROUND_IDS = ['plain', 'meadow', 'night'] as const;
export const GAME_IDS = ['snakes', 'goose', 'memory'] as const;
export const GAME_SIZES = ['small', 'medium', 'large'] as const;
export const SHEET_IDS = ['coloring-1', 'coloring-2', 'recipe-1', 'recipe-2', 'craft-1', 'craft-2', 'together-1', 'together-2'] as const;
export const BOARD_IDS = ['farm-small', 'farm-medium', 'farm-large', 'farm-end', 'goose-farm'] as const;
export const FIGURE_IDS = ['goose', 'mother-goose', 'coop', 'bridge', 'puddle', 'barn', 'maze', 'well', 'fence'] as const;
export const SIGN_IDS = ['backpack', 'drawer'] as const;

export type BoxStyle = (typeof BOX_STYLES)[number];
export type ItemId = (typeof ITEM_IDS)[number];
export type AvatarId = (typeof AVATAR_IDS)[number];
export type PawnFigure = (typeof PAWN_FIGURES)[number];
export type PawnMaterial = 'wood' | 'silver';
export type PawnId = `${PawnMaterial}-${PawnFigure}`;
export type FrameId = (typeof FRAME_IDS)[number];
export type BackgroundId = (typeof BACKGROUND_IDS)[number];
export type GameSize = (typeof GAME_SIZES)[number];
export type SheetId = (typeof SHEET_IDS)[number];
export type BoardId = (typeof BOARD_IDS)[number];
export type FigureId = (typeof FIGURE_IDS)[number];

export const PAWN_IDS: readonly PawnId[] = (['wood', 'silver'] as const).flatMap((material) =>
  PAWN_FIGURES.map((figure) => `${material}-${figure}` as const),
);

export type Seat =
  | { kind: 'profile'; profileId: string; avatar: AvatarId; pawn: PawnId }
  | { kind: 'guest' | 'bot'; avatar: AvatarId; pawn: PawnId };
export interface SnakesState { size: GameSize; seats: Seat[]; positions: number[]; turn: number; winner: number | null }
export interface MemoryState { size: GameSize; seats: Seat[]; cards: ItemId[]; matchedBy: (number | null)[]; faceUp: number[]; turn: number }
export interface GooseState { size: GameSize; seats: Seat[]; positions: number[]; resting: boolean[]; turn: number; winner: number | null }
export interface GameStates { snakes: SnakesState; goose: GooseState; memory: MemoryState }
export type GameId = keyof GameStates;
export type Slots = readonly (ItemId | null)[];

export interface Profile {
  id: string; name: string; avatar: AvatarId; pawn: PawnId;
  startStyle: BoxStyle; secondStyle: BoxStyle | null; boxStyle: BoxStyle;
  frame: FrameId; background: BackgroundId; slots: Slots;
  stars: number; celebratedLevel: number; celebratedRewards: string[];
  savedGames: { [Game in GameId]: GameStates[Game] | null };
  createdAt: string;
}
export interface AppData { version: 4; profiles: Profile[]; settings: { muted: boolean; volume: number }; lastExportAt: string | null; lastProfileId?: string }

export const CURRENT_VERSION: AppData['version'] = 4;
export const MAX_PROFILES = 6;
export const MAX_SEATS = 4;
export const SLOT_COUNT = 6;
export const MAX_NAME_LENGTH = 20;
export const DEFAULT_VOLUME = 0.7;
export const SNAKES_CELL_COUNTS: Readonly<Record<GameSize, number>> = { small: 40, medium: 60, large: 80 };
export const GOOSE_CELL_COUNTS: Readonly<Record<GameSize, number>> = { small: 21, medium: 42, large: 63 };
export const MEMORY_CARD_COUNTS: Readonly<Record<GameSize, number>> = { small: 6, medium: 12, large: 16 };

/**
 * Creates the data of an app that has never been used.
 */
export function emptyAppData(): AppData {
  return { version: CURRENT_VERSION, profiles: [], settings: { muted: false, volume: DEFAULT_VOLUME }, lastExportAt: null };
}
