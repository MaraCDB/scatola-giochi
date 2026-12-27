import { describe, expect, it } from 'vitest';
import { AVATAR_NAMES, TEXT } from '../../content/text.it';
import type { AvatarId } from '../../data/model';
import { makeProfiles } from '../../test/render-app';
import { buildSeats, seatName } from './seats';

const [anna, bruno, carla, dario, elena] = makeProfiles('Anna', 'Bruno', 'Carla', 'Dario', 'Elena');
const kinds = (seats: ReturnType<typeof buildSeats>) => seats.map((seat) => seat.kind);
const pawns = (seats: ReturnType<typeof buildSeats>) => seats.map((seat) => seat.pawn);
const guestsOf = (...avatars: AvatarId[]) => avatars.map((avatar) => ({ avatar, pawn: `silver-${avatar}` as const }));

describe('buildSeats', () => {
  it('adds a bot when playing snakes alone', () => {
    expect(buildSeats('snakes', anna, [], [], false)).toEqual([
      { kind: 'profile', profileId: anna.id, avatar: anna.avatar, pawn: anna.pawn },
      { kind: 'bot', avatar: 'cow', pawn: 'silver-cow' },
    ]);
  });

  it('never adds a bot to memory', () => {
    expect(kinds(buildSeats('memory', anna, [], [], false))).toEqual(['profile']);
    expect(kinds(buildSeats('memory', anna, [bruno], guestsOf('cow'), true))).toEqual(['profile', 'profile', 'guest']);
  });

  it('seats at least two players at snakes, with the bot only when alone or asked', () => {
    expect(buildSeats('snakes', anna, [], [], false)).toHaveLength(2);
    expect(kinds(buildSeats('snakes', anna, [], guestsOf('cow'), false))).toEqual(['profile', 'guest']);
    expect(kinds(buildSeats('snakes', anna, [bruno], [], false))).toEqual(['profile', 'profile']);
    expect(kinds(buildSeats('snakes', anna, [bruno], guestsOf('cow'), true))).toEqual(['profile', 'profile', 'guest', 'bot']);
  });

  it('stops at four seats', () => {
    const seats = buildSeats('snakes', anna, [bruno, carla, dario, elena], guestsOf('cow', 'dragon'), true);

    const profileIds = seats.map((seat) => seat.kind === 'profile' && seat.profileId);
    expect(profileIds).toEqual([anna.id, bruno.id, carla.id, dario.id]);
    const crowded = buildSeats('snakes', anna, [bruno], guestsOf('cow', 'dragon', 'rabbit'), true);
    expect(kinds(crowded)).toEqual(['profile', 'profile', 'guest', 'guest']);
  });

  it('keeps the animals of the guests, and gives the robot a free one', () => {
    const seats = buildSeats('snakes', anna, [], guestsOf('rabbit', 'cow'), true);

    expect(seats.map((seat) => seat.avatar)).toEqual(['cat', 'rabbit', 'cow', 'dragon']);
  });

  it('moves only the guest whose animal a sibling has, to an animal that no guest keeps', () => {
    const cowChild = { ...bruno, avatar: 'cow' as const };

    const seats = buildSeats('snakes', anna, [cowChild], guestsOf('cow', 'dragon'), false);

    expect(seats.map((seat) => seat.avatar)).toEqual(['cat', 'cow', 'rabbit', 'dragon']);
  });

  it('gives guests a free silver pawn', () => {
    const cowChild = { ...bruno, avatar: 'cow' as const, pawn: 'silver-cow' as const };

    const seats = buildSeats('snakes', anna, [cowChild], guestsOf('cow', 'dragon'), false);

    expect(pawns(seats)).toEqual(['silver-cat', 'silver-cow', 'silver-car', 'silver-dragon']);
  });

  it('seats a child with the pawn of the profile, and leaves the silver one to a guest', () => {
    const goldenAnna = { ...anna, pawn: 'gold-cat' as const };

    const seats = buildSeats('snakes', goldenAnna, [], guestsOf('cat'), true);

    expect(pawns(seats)).toEqual(['gold-cat', 'silver-cat', 'silver-cow']);
  });
});

describe('seatName', () => {
  it('names profiles, guests and the bot, and falls back to the avatar of a missing profile', () => {
    const seats = buildSeats('snakes', anna, [bruno], guestsOf('cow'), true);

    expect(seats.map((_, index) => seatName(seats, index, [anna]))).toEqual([
      'Anna',
      AVATAR_NAMES.cat,
      TEXT.guest,
      TEXT.robot,
    ]);
  });

  it('numbers two guests', () => {
    const seats = buildSeats('snakes', anna, [], guestsOf('cow', 'dragon'), false);

    expect([1, 2].map((index) => seatName(seats, index, [anna]))).toEqual([`${TEXT.guest} 1`, `${TEXT.guest} 2`]);
  });
});
