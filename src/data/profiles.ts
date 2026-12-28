import { MAX_NAME_LENGTH, MAX_PROFILES, SLOT_COUNT, type AppData, type BoxStyle, type Profile, type Slots } from './model';

const ID_BYTE_COUNT = 16;

function createId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(ID_BYTE_COUNT)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function createStartingSlots(): Slots {
  return Array.from({ length: SLOT_COUNT }, (_, index) => (index === 0 ? 'die' : null));
}

/**
 * Creates a new profile. Throws a `RangeError` when the trimmed name is empty or too long, so validate it first.
 */
export function createProfile(input: { name: string; avatar: 'cat' | 'cow'; startStyle: BoxStyle }, now: Date): Profile {
  const name = input.name.trim();
  if (name === '' || name.length > MAX_NAME_LENGTH) {
    throw new RangeError(`A profile name needs 1 to ${MAX_NAME_LENGTH} characters`);
  }
  return {
    id: createId(),
    name,
    avatar: input.avatar,
    pawn: `wood-${input.avatar}`,
    startStyle: input.startStyle,
    secondStyle: null,
    boxStyle: input.startStyle,
    frame: 'plain',
    background: 'plain',
    slots: createStartingSlots(),
    stars: 0,
    celebratedLevel: 1,
    celebratedRewards: [],
    savedGames: { snakes: null, goose: null, memory: null },
    createdAt: now.toISOString(),
  };
}

/**
 * Returns the data with the profile added, or the same data when there is no room for another profile.
 */
export function addProfile(data: AppData, profile: Profile): AppData {
  if (data.profiles.length >= MAX_PROFILES) return data;
  return { ...data, profiles: [...data.profiles, profile] };
}

/**
 * Style of the box while it is closed: the one of the last child who opened it, else of the first child, else tin.
 */
export function lidStyle({ profiles, lastProfileId }: AppData): BoxStyle {
  const owner = profiles.find((profile) => profile.id === lastProfileId) ?? profiles.at(0);
  return owner?.boxStyle ?? 'tin';
}

/**
 * Returns the data with one profile changed, or the same data when the id is unknown or the change keeps the profile.
 */
export function updateProfile(data: AppData, id: string, change: (profile: Profile) => Profile): AppData {
  const current = data.profiles.find((profile) => profile.id === id);
  if (current === undefined) return data;
  const changed = change(current);
  if (changed === current) return data;
  return { ...data, profiles: data.profiles.map((profile) => (profile === current ? changed : profile)) };
}
