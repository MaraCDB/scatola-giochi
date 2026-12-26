import { AVATAR_NAMES, TEXT } from '../../content/text.it';
import { AVATAR_IDS, MAX_SEATS, type AvatarId, type GameId, type Profile, type Seat } from '../../data/model';

function findFreeAvatar(seats: readonly Seat[]): AvatarId {
  return AVATAR_IDS.find((avatar) => seats.every((seat) => seat.avatar !== avatar)) ?? AVATAR_IDS[0];
}

/**
 * Seats of a new game: the owner, then the chosen siblings in order, the guests and the robot, cut at four.
 * Snakes and Ladders adds the robot to a player who is alone, memory never has one.
 */
export function buildSeats(
  game: GameId,
  owner: Profile,
  siblings: Profile[],
  guests: number,
  withBot: boolean,
): Seat[] {
  const seats: Seat[] = [owner, ...siblings]
    .slice(0, MAX_SEATS)
    .map((profile) => ({ kind: 'profile', profileId: profile.id, avatar: profile.avatar }));
  const isAlone = seats.length + guests === 1;
  const others: ('guest' | 'bot')[] = Array.from({ length: guests }, () => 'guest');
  if (game === 'snakes' && (withBot || isAlone)) others.push('bot');
  for (const kind of others.slice(0, MAX_SEATS - seats.length)) seats.push({ kind, avatar: findFreeAvatar(seats) });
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
