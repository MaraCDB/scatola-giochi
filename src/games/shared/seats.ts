import { AVATAR_NAMES, TEXT } from '../../content/text.it';
import { AVATAR_IDS, MAX_SEATS, type AvatarId, type GameId, type Profile, type Seat } from '../../data/model';

export const HAS_ROBOT: Readonly<Record<GameId, boolean>> = { snakes: true, memory: false };

/**
 * First animal that nobody at these seats has, or the first of all when every animal is taken.
 */
export function findFreeAvatar(taken: readonly Pick<Seat, 'avatar'>[]): AvatarId {
  return AVATAR_IDS.find((avatar) => taken.every((seat) => seat.avatar !== avatar)) ?? AVATAR_IDS[0];
}

/**
 * Seats of a new game: the owner, then the chosen siblings in order, the guests and the robot, cut at four.
 * `guests` holds the animal of each guest: a guest keeps it unless an owner or sibling has it, and then takes one
 * that no other guest keeps. A game with a robot adds it on request, and always to a player who is alone.
 */
export function buildSeats(
  game: GameId,
  owner: Profile,
  siblings: Profile[],
  guests: readonly AvatarId[],
  withBot: boolean,
): Seat[] {
  const seats: Seat[] = [owner, ...siblings]
    .slice(0, MAX_SEATS)
    .map((profile) => ({ kind: 'profile', profileId: profile.id, avatar: profile.avatar }));
  const isAlone = seats.length + guests.length === 1;
  const seatedGuests = guests.slice(0, MAX_SEATS - seats.length);
  const kept = seatedGuests
    .filter((wanted) => seats.every((seat) => seat.avatar !== wanted))
    .map((avatar) => ({ avatar }));
  for (const wanted of seatedGuests) {
    const isKept = kept.some(({ avatar }) => avatar === wanted);
    seats.push({ kind: 'guest', avatar: isKept ? wanted : findFreeAvatar([...seats, ...kept]) });
  }
  if (HAS_ROBOT[game] && (withBot || isAlone) && seats.length < MAX_SEATS) {
    seats.push({ kind: 'bot', avatar: findFreeAvatar(seats) });
  }
  return seats;
}

/**
 * Name of a seat for screen readers. Guests are numbered when there is more than one.
 */
export function seatName(seats: readonly Seat[], index: number, profiles: readonly Profile[]): string {
  const seat = seats[index];
  if (seat.kind === 'profile') {
    return profiles.find((profile) => profile.id === seat.profileId)?.name ?? AVATAR_NAMES[seat.avatar];
  }
  if (seat.kind === 'bot') return TEXT.robot;
  const guests = seats.filter((candidate) => candidate.kind === 'guest');
  return guests.length === 1 ? TEXT.guest : `${TEXT.guest} ${guests.indexOf(seat) + 1}`;
}
