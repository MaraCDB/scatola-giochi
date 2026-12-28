import {
  AVATAR_IDS,
  BACKGROUND_IDS,
  BOX_STYLES,
  CURRENT_VERSION,
  FRAME_IDS,
  GAME_SIZES,
  GOOSE_CELL_COUNTS,
  ITEM_IDS,
  MAX_NAME_LENGTH,
  MAX_PROFILES,
  MAX_SEATS,
  MEMORY_CARD_COUNTS,
  PAWN_IDS,
  SLOT_COUNT,
  SNAKES_CELL_COUNTS,
  type AppData,
  type GameSize,
  type GooseState,
  type ItemId,
  type MemoryState,
  type Profile,
  type Seat,
  type SnakesState,
} from './model';

export type ValidationResult = { status: 'ok'; data: AppData } | { status: 'newer' } | { status: 'invalid' };

type RawRecord = Record<string, unknown>;

const MIN_RACE_SEATS = 2;
const MIN_MEMORY_SEATS = 1;
const MAX_FACE_UP_CARDS = 2;
const SQUARE_BOARDS = {
  small: { lastCell: 36, ratio: 1 },
  medium: { lastCell: 64, ratio: 60 / 64 },
  large: { lastCell: 100, ratio: 80 / 100 },
};

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VERSION_STEPS: readonly ((document: RawRecord) => RawRecord)[] = [addPawns, fitSnakesToPaths, addGoose];

function isOneOf<Option extends string>(options: readonly Option[], value: unknown): value is Option {
  return (options as readonly unknown[]).includes(value);
}

function isIntegerBetween(value: unknown, minimum: number, maximum: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= minimum && (value as number) <= maximum;
}

function isArrayOf<Item>(value: unknown, isItem: (item: unknown) => item is Item): value is Item[] {
  return Array.isArray(value) && value.every(isItem);
}

function hasNoRepeats(values: readonly unknown[]): boolean {
  return new Set(values).size === values.length;
}

function isText(value: unknown): value is string {
  return typeof value === 'string';
}

function isFilledText(value: unknown): value is string {
  return isText(value) && value.trim() !== '';
}

function isDateText(value: unknown): value is string {
  return isText(value) && !Number.isNaN(Date.parse(value));
}

function isItemId(value: unknown): value is ItemId {
  return isOneOf(ITEM_IDS, value);
}

function isSeat(value: unknown): value is Seat {
  if (!isRecord(value) || !isOneOf(AVATAR_IDS, value.avatar) || !isOneOf(PAWN_IDS, value.pawn)) return false;
  if (value.kind === 'profile') return isFilledText(value.profileId);
  return value.kind === 'guest' || value.kind === 'bot';
}

function isSeatList(value: unknown, minimumSeats: number): value is Seat[] {
  return isArrayOf(value, isSeat) && value.length >= minimumSeats && value.length <= MAX_SEATS;
}

function isRaceState(
  value: unknown,
  cellCounts: Readonly<Record<GameSize, number>>,
): value is RawRecord & SnakesState {
  if (!isRecord(value)) return false;
  const { size, seats, positions, turn, winner } = value;
  if (!isOneOf(GAME_SIZES, size) || !isSeatList(seats, MIN_RACE_SEATS)) return false;
  const lastSeat = seats.length - 1;
  return (
    Array.isArray(positions) &&
    positions.length === seats.length &&
    positions.every((position) => isIntegerBetween(position, 1, cellCounts[size])) &&
    isIntegerBetween(turn, 0, lastSeat) &&
    (winner === null || isIntegerBetween(winner, 0, lastSeat))
  );
}

function isSnakesState(value: unknown): value is SnakesState {
  return isRaceState(value, SNAKES_CELL_COUNTS);
}

function isGooseState(value: unknown): value is GooseState {
  if (!isRaceState(value, GOOSE_CELL_COUNTS)) return false;
  const { resting, seats, winner } = value;
  return (
    Array.isArray(resting) &&
    resting.length === seats.length &&
    resting.every((isResting) => typeof isResting === 'boolean') &&
    (winner === null || !resting[winner])
  );
}

function areCardsInPairs(cards: readonly ItemId[], matchedBy: readonly unknown[]): boolean {
  const indexesByItem = new Map<ItemId, number[]>();
  cards.forEach((item, index) => indexesByItem.set(item, [...(indexesByItem.get(item) ?? []), index]));
  return [...indexesByItem.values()].every(
    (indexes) => indexes.length === 2 && matchedBy[indexes[0]] === matchedBy[indexes[1]],
  );
}

function isMemoryState(value: unknown): value is MemoryState {
  if (!isRecord(value)) return false;
  const { size, seats, cards, matchedBy, faceUp, turn } = value;
  if (!isOneOf(GAME_SIZES, size) || !isSeatList(seats, MIN_MEMORY_SEATS)) return false;
  if (seats.some((seat) => seat.kind === 'bot')) return false;
  if (!isArrayOf(cards, isItemId) || cards.length !== MEMORY_CARD_COUNTS[size]) return false;
  const lastSeat = seats.length - 1;
  return (
    Array.isArray(matchedBy) &&
    matchedBy.length === cards.length &&
    matchedBy.every((seatIndex) => seatIndex === null || isIntegerBetween(seatIndex, 0, lastSeat)) &&
    areCardsInPairs(cards, matchedBy) &&
    Array.isArray(faceUp) &&
    faceUp.length <= MAX_FACE_UP_CARDS &&
    hasNoRepeats(faceUp) &&
    faceUp.every((index) => isIntegerBetween(index, 0, cards.length - 1) && matchedBy[index] === null) &&
    isIntegerBetween(turn, 0, lastSeat)
  );
}

function areSlots(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length === SLOT_COUNT &&
    value.every((slot) => slot === null || isItemId(slot)) &&
    hasNoRepeats(value.filter((slot) => slot !== null))
  );
}

function isProfile(value: unknown): value is Profile {
  if (!isRecord(value)) return false;
  const { savedGames } = value;
  return (
    isFilledText(value.id) &&
    isFilledText(value.name) &&
    value.name.length <= MAX_NAME_LENGTH &&
    isOneOf(AVATAR_IDS, value.avatar) &&
    isOneOf(PAWN_IDS, value.pawn) &&
    isOneOf(BOX_STYLES, value.startStyle) &&
    (value.secondStyle === null || isOneOf(BOX_STYLES, value.secondStyle)) &&
    isOneOf(BOX_STYLES, value.boxStyle) &&
    isOneOf(FRAME_IDS, value.frame) &&
    isOneOf(BACKGROUND_IDS, value.background) &&
    areSlots(value.slots) &&
    isIntegerBetween(value.stars, 0, Number.MAX_SAFE_INTEGER) &&
    isIntegerBetween(value.celebratedLevel, 1, Number.MAX_SAFE_INTEGER) &&
    isArrayOf(value.celebratedRewards, isText) &&
    isRecord(savedGames) &&
    (savedGames.snakes === null || isSnakesState(savedGames.snakes)) &&
    (savedGames.goose === null || isGooseState(savedGames.goose)) &&
    (savedGames.memory === null || isMemoryState(savedGames.memory)) &&
    isDateText(value.createdAt)
  );
}

function dropBrokenGames(profile: unknown): unknown {
  if (!isRecord(profile)) return profile;
  const savedGames = isRecord(profile.savedGames) ? profile.savedGames : {};
  const { snakes, goose, memory } = savedGames;
  return {
    ...profile,
    savedGames: {
      ...savedGames,
      snakes: isSnakesState(snakes) ? snakes : null,
      goose: isGooseState(goose) ? goose : null,
      memory: isMemoryState(memory) ? memory : null,
    },
  };
}

function changeProfiles(document: RawRecord, change: (profile: unknown) => unknown): RawRecord {
  const { profiles } = document;
  return Array.isArray(profiles) ? { ...document, profiles: profiles.map(change) } : document;
}

function withAvatarPawn(value: unknown): unknown {
  if (!isRecord(value) || !isOneOf(AVATAR_IDS, value.avatar)) return value;
  return { ...value, pawn: `wood-${value.avatar}` };
}

function withSeatPawns(state: unknown): unknown {
  if (!isRecord(state) || !Array.isArray(state.seats)) return state;
  return { ...state, seats: state.seats.map(withAvatarPawn) };
}

function withProfilePawns(profile: unknown): unknown {
  if (!isRecord(profile) || !isRecord(profile.savedGames)) return withAvatarPawn(profile);
  const games = Object.entries(profile.savedGames).map(([game, state]) => [game, withSeatPawns(state)]);
  return withAvatarPawn({ ...profile, savedGames: Object.fromEntries(games) });
}

function addPawns(document: RawRecord): RawRecord {
  return { ...changeProfiles(document, withProfilePawns), version: 2 };
}

function withPathPositions(state: unknown): unknown {
  if (!isRecord(state) || !isOneOf(GAME_SIZES, state.size) || !Array.isArray(state.positions)) return state;
  const { lastCell, ratio } = SQUARE_BOARDS[state.size];
  const positions = state.positions.map((position) => {
    if (!Number.isInteger(position)) return position;
    return (position as number) > lastCell ? 0 : Math.round((position as number) * ratio);
  });
  return { ...state, positions };
}

function withProfilePathPositions(profile: unknown): unknown {
  if (!isRecord(profile) || !isRecord(profile.savedGames)) return profile;
  const { savedGames } = profile;
  return { ...profile, savedGames: { ...savedGames, snakes: withPathPositions(savedGames.snakes) } };
}

function fitSnakesToPaths(document: RawRecord): RawRecord {
  return { ...changeProfiles(document, withProfilePathPositions), version: 3 };
}

function withEmptyGooseSlot(profile: unknown): unknown {
  if (!isRecord(profile) || !isRecord(profile.savedGames)) return profile;
  return { ...profile, savedGames: { ...profile.savedGames, goose: null } };
}

function addGoose(document: RawRecord): RawRecord {
  return { ...changeProfiles(document, withEmptyGooseSlot), version: 4 };
}

function dropBrokenLastProfile(document: RawRecord): RawRecord {
  const { lastProfileId, ...rest } = document;
  return isFilledText(lastProfileId) ? document : rest;
}

function isSettings(value: unknown): value is AppData['settings'] {
  return (
    isRecord(value) &&
    typeof value.muted === 'boolean' &&
    typeof value.volume === 'number' &&
    value.volume >= 0 &&
    value.volume <= 1
  );
}

function isAppData(value: RawRecord): value is RawRecord & AppData {
  const { version, profiles, settings, lastExportAt } = value;
  return (
    version === CURRENT_VERSION &&
    isArrayOf(profiles, isProfile) &&
    profiles.length <= MAX_PROFILES &&
    hasNoRepeats(profiles.map((profile) => profile.id)) &&
    isSettings(settings) &&
    (lastExportAt === null || isDateText(lastExportAt))
  );
}

/**
 * Brings a parsed document to the current version and checks its content, without ever throwing on parsed JSON.
 * With `canDropBrokenGames` a saved game that cannot be used becomes `null` instead of making the document invalid.
 */
export function upgradeAndValidate(raw: unknown, { canDropBrokenGames = false } = {}): ValidationResult {
  if (!isRecord(raw)) return { status: 'invalid' };
  const { version } = raw;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return { status: 'invalid' };
  if (version > CURRENT_VERSION) return { status: 'newer' };
  const upgraded = VERSION_STEPS.slice(version - 1).reduce((current, upgrade) => upgrade(current), raw);
  const document = dropBrokenLastProfile(canDropBrokenGames ? changeProfiles(upgraded, dropBrokenGames) : upgraded);
  return isAppData(document) ? { status: 'ok', data: document } : { status: 'invalid' };
}
