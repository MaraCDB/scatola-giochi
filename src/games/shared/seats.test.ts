import { describe, expect, it } from 'vitest';
import { AVATAR_NAMES, TEXT } from '../../content/text.it';
import type { AvatarId, Profile } from '../../data/model';
import { makeProfiles } from '../../test/render-app';
import { buildSeats, seatInitial, seatName, type AddedPlayer } from './seats';

const [anna, bruno, carla, dario, elena] = makeProfiles('Anna', 'Bruno', 'Carla', 'Dario', 'Elena');
const kinds = (seats: ReturnType<typeof buildSeats>) => seats.map((seat) => seat.kind);
const pawns = (seats: ReturnType<typeof buildSeats>) => seats.map((seat) => seat.pawn);
const guestsOf = (...avatars: AvatarId[]) =>
  avatars.map((avatar): AddedPlayer => ({ kind: 'guest', look: { avatar, pawn: `wood-${avatar}` as const } }));
const joined = (...profiles: Profile[]) => profiles.map((profile): AddedPlayer => ({ kind: 'profile', profile }));
const robot: AddedPlayer = { kind: 'bot' };

describe('buildSeats', () => {
  it('adds a bot when playing snakes alone', () => {
    expect(buildSeats('snakes', anna, [])).toEqual([
      { kind: 'profile', profileId: anna.id, avatar: anna.avatar, pawn: anna.pawn },
      { kind: 'bot', avatar: 'cow', pawn: 'wood-cow' },
    ]);
  });

  it('never adds a bot to memory', () => {
    expect(kinds(buildSeats('memory', anna, []))).toEqual(['profile']);
    expect(kinds(buildSeats('memory', anna, [robot, ...joined(bruno), ...guestsOf('cow')]))).toEqual([
      'profile',
      'profile',
      'guest',
    ]);
  });

  it('keeps the players in the order they were added', () => {
    const seats = buildSeats('snakes', anna, [...guestsOf('cow'), ...joined(carla), ...joined(bruno)]);

    expect(kinds(seats)).toEqual(['profile', 'guest', 'profile', 'profile']);
    const profileIds = seats.flatMap((seat) => (seat.kind === 'profile' ? [seat.profileId] : []));
    expect(profileIds).toEqual([anna.id, carla.id, bruno.id]);
  });

  it('keeps the robot in its place when a sibling joins after it', () => {
    expect(kinds(buildSeats('snakes', anna, [robot, ...joined(bruno)]))).toEqual(['profile', 'bot', 'profile']);
  });

  it('seats the robot by itself only for an owner who is alone', () => {
    expect(kinds(buildSeats('snakes', anna, guestsOf('cow')))).toEqual(['profile', 'guest']);
    expect(kinds(buildSeats('goose', anna, joined(bruno)))).toEqual(['profile', 'profile']);
    expect(kinds(buildSeats('goose', anna, []))).toEqual(['profile', 'bot']);
  });

  it('stops at four seats', () => {
    const seats = buildSeats('snakes', anna, joined(bruno, carla, dario, elena));

    const profileIds = seats.map((seat) => seat.kind === 'profile' && seat.profileId);
    expect(profileIds).toEqual([anna.id, bruno.id, carla.id, dario.id]);
  });

  it('gives no animal and no pawn twice', () => {
    const cowChild = { ...bruno, avatar: 'cow' as const, pawn: 'wood-cow' as const };

    const seats = buildSeats('snakes', anna, [robot, ...guestsOf('cow'), ...joined(cowChild)]);

    expect(new Set(seats.map((seat) => seat.avatar)).size).toBe(4);
    expect(new Set(pawns(seats)).size).toBe(4);
  });

  it('keeps the animals of the guests, and gives the robot a free one', () => {
    const seats = buildSeats('snakes', anna, [robot, ...guestsOf('rabbit', 'cow')]);

    expect(seats.map((seat) => seat.avatar)).toEqual(['cat', 'dragon', 'rabbit', 'cow']);
  });

  it('moves only the guest whose animal a sibling has, to an animal that no guest keeps', () => {
    const cowChild = { ...bruno, avatar: 'cow' as const };

    const seats = buildSeats('snakes', anna, [...joined(cowChild), ...guestsOf('cow', 'dragon')]);

    expect(seats.map((seat) => seat.avatar)).toEqual(['cat', 'cow', 'rabbit', 'dragon']);
  });

  it('gives guests a free wooden pawn', () => {
    const cowChild = { ...bruno, avatar: 'cow' as const, pawn: 'wood-cow' as const };

    const seats = buildSeats('snakes', anna, [...joined(cowChild), ...guestsOf('cow', 'dragon')]);

    expect(pawns(seats)).toEqual(['wood-cat', 'wood-cow', 'wood-car', 'wood-dragon']);
  });

  it('seats a child with the pawn of the profile, and leaves the wooden one to a guest', () => {
    const silverAnna = { ...anna, pawn: 'silver-cat' as const };

    const seats = buildSeats('snakes', silverAnna, [robot, ...guestsOf('cat')]);

    expect(pawns(seats)).toEqual(['silver-cat', 'wood-cow', 'wood-cat']);
  });
});

describe('seatName', () => {
  it('names profiles, guests and the bot, and falls back to the avatar of a missing profile', () => {
    const seats = buildSeats('snakes', anna, [...joined(bruno), ...guestsOf('cow'), robot]);

    expect(seats.map((_, index) => seatName(seats, index, [anna]))).toEqual([
      'Anna',
      AVATAR_NAMES.cat,
      TEXT.guest,
      TEXT.robot,
    ]);
  });

  it('numbers two guests', () => {
    const seats = buildSeats('snakes', anna, guestsOf('cow', 'dragon'));

    expect([1, 2].map((index) => seatName(seats, index, [anna]))).toEqual([`${TEXT.guest} 1`, `${TEXT.guest} 2`]);
  });
});

describe('seatInitial', () => {
  const initials = (seats: ReturnType<typeof buildSeats>, profiles = [anna]) =>
    seats.map((_, index) => seatInitial(seats, index, profiles));

  it.each([
    ['anna', 'A'],
    [' èlia', 'È'],
    [' Èlia', 'È'],
    ['🦊 Leo', '🦊'],
  ])('takes the first character of the name %j in upper case', (name, initial) => {
    const seats = buildSeats('memory', anna, []);

    expect(seatInitial(seats, 0, [{ ...anna, name }])).toBe(initial);
  });

  it('gives the robot and a single guest the initial of their names', () => {
    expect(initials(buildSeats('snakes', anna, [...guestsOf('cow'), robot]))).toEqual(['A', 'O', 'R']);
  });

  it('gives each of two guests its number', () => {
    expect(initials(buildSeats('snakes', anna, guestsOf('cow', 'dragon')))).toEqual(['A', '1', '2']);
  });

  it('falls back to the animal of a deleted profile', () => {
    const seats = buildSeats('memory', anna, []);

    expect(initials(seats, [])).toEqual([AVATAR_NAMES.cat[0].toLocaleUpperCase('it')]);
  });
});
