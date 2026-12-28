import { AVATAR_NAMES, TEXT } from '../../content/text.it';
import { AVATAR_IDS, MAX_SEATS, type AvatarId, type GameId, type Profile, type Seat } from '../../data/model';
import { findFreePawn } from './pawns';

export const HAS_ROBOT: Readonly<Record<GameId, boolean>> = { snakes: true, goose: true, memory: false };

export type GuestLook = Pick<Seat, 'avatar' | 'pawn'>;

/**
 * First animal that nobody at these seats has, or the first of all when every animal is taken.
 */
export function findFreeAvatar(taken: readonly Pick<Seat, 'avatar'>[]): AvatarId {
  return AVATAR_IDS.find((avatar) => taken.every((seat) => seat.avatar !== avatar)) ?? AVATAR_IDS[0];
}

/**
 * Seats of a new game: the owner, then the chosen siblings in order, the guests and the robot, cut at four.
 * `guests` holds the animal and the pawn of each guest: a guest keeps each of them unless an owner or sibling has it,
 * and then takes one that no other guest keeps. A game with a robot adds it on request, and always to a player who is
 * alone.
 */
export function buildSeats(
  game: GameId,
  owner: Profile,
  siblings: Profile[],
  guests: readonly GuestLook[],
  withBot: boolean,
): Seat[] {
  const seats: Seat[] = [owner, ...siblings]
    .slice(0, MAX_SEATS)
    .map((profile) => ({ kind: 'profile', profileId: profile.id, avatar: profile.avatar, pawn: profile.pawn }));
  const isAlone = seats.length + guests.length === 1;
  const seatedGuests = guests.slice(0, MAX_SEATS - seats.length);
  const keptAvatars = seatedGuests.filter(({ avatar }) => seats.every((seat) => seat.avatar !== avatar));
  const keptPawns = seatedGuests.filter(({ pawn }) => seats.every((seat) => seat.pawn !== pawn));
  for (const wanted of seatedGuests) {
    seats.push({
      kind: 'guest',
      avatar: keptAvatars.includes(wanted) ? wanted.avatar : findFreeAvatar([...seats, ...keptAvatars]),
      pawn: keptPawns.includes(wanted) ? wanted.pawn : findFreePawn([...seats, ...keptPawns]),
    });
  }
  if (HAS_ROBOT[game] && (withBot || isAlone) && seats.length < MAX_SEATS) {
    seats.push({ kind: 'bot', avatar: findFreeAvatar(seats), pawn: findFreePawn(seats) });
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

/**
 * Letter or number that tells a seat apart on the board: the first character of its name in upper case, or the number of
 * the guest when there is more than one.
 */
export function seatInitial(seats: readonly Seat[], index: number, profiles: readonly Profile[]): string {
  const guests = seats.filter((seat) => seat.kind === 'guest');
  if (seats[index].kind === 'guest' && guests.length > 1) return String(guests.indexOf(seats[index]) + 1);
  const [first = ''] = Array.from(seatName(seats, index, profiles).trimStart());
  return first.toLocaleUpperCase('it');
}

/**
 * Result of a finished game: congratulations to every winner, or the news that the robot won.
 */
export function gameResult(seats: readonly Seat[], winners: readonly number[], profiles: readonly Profile[]): string {
  if (winners.some((winner) => seats[winner].kind === 'bot')) return TEXT.robotWon;
  return TEXT.congratulations(winners.map((winner) => seatName(seats, winner, profiles)));
}
