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

export type AddedPlayer = { kind: 'bot' } | { kind: 'profile'; profile: Profile } | { kind: 'guest'; look: GuestLook };

/**
 * Seat of a child with a profile, who plays with the animal and the pawn of that profile.
 */
export const profileSeat = ({ id, avatar, pawn }: Profile): Seat => ({ kind: 'profile', profileId: id, avatar, pawn });

/**
 * Seats of a new game: the owner, then the added players in the order they were added, cut at four. A guest keeps the
 * animal and the pawn of its `look` unless an owner or sibling has them, and then takes one that no other guest keeps.
 * The robot takes an animal and a pawn that nobody else has. A game with a robot always adds it to a player who is
 * alone, and a game without one never seats it.
 */
export function buildSeats(game: GameId, owner: Profile, added: readonly AddedPlayer[]): Seat[] {
  const players = added.filter((player) => player.kind !== 'bot' || HAS_ROBOT[game]).slice(0, MAX_SEATS - 1);
  if (HAS_ROBOT[game] && players.length === 0) players.push({ kind: 'bot' });

  const taken = [owner, ...players.flatMap((player) => (player.kind === 'profile' ? [player.profile] : []))].map(
    profileSeat,
  );
  const looks = players.flatMap((player) => (player.kind === 'guest' ? [player.look] : []));
  const keptAvatars = looks.filter(({ avatar }) => taken.every((seat) => seat.avatar !== avatar));
  const keptPawns = looks.filter(({ pawn }) => taken.every((seat) => seat.pawn !== pawn));
  const guestSeats = looks.map((wanted) => {
    const seat: Seat = {
      kind: 'guest',
      avatar: keptAvatars.includes(wanted) ? wanted.avatar : findFreeAvatar([...taken, ...keptAvatars]),
      pawn: keptPawns.includes(wanted) ? wanted.pawn : findFreePawn([...taken, ...keptPawns]),
    };
    taken.push(seat);
    return seat;
  });

  return [
    profileSeat(owner),
    ...players.map((player): Seat => {
      if (player.kind === 'profile') return profileSeat(player.profile);
      if (player.kind === 'guest') return guestSeats.shift()!;
      return { kind: 'bot', avatar: findFreeAvatar(taken), pawn: findFreePawn(taken) };
    }),
  ];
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
