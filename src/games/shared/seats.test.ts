import { describe, expect, it } from 'vitest';
import { AVATAR_NAMES, TEXT } from '../../content/text.it';
import { makeProfiles } from '../../test/render-app';
import { buildSeats, seatName } from './seats';

const [anna, bruno, carla, dario, elena] = makeProfiles('Anna', 'Bruno', 'Carla', 'Dario', 'Elena');
const kinds = (seats: ReturnType<typeof buildSeats>) => seats.map((seat) => seat.kind);

describe('buildSeats', () => {
  it('adds a bot when playing snakes alone', () => {
    expect(buildSeats('snakes', anna, [], 0, false)).toEqual([
      { kind: 'profile', profileId: anna.id, avatar: anna.avatar },
      { kind: 'bot', avatar: 'cow' },
    ]);
  });

  it('never adds a bot to memory', () => {
    expect(kinds(buildSeats('memory', anna, [], 0, false))).toEqual(['profile']);
    expect(kinds(buildSeats('memory', anna, [bruno], 1, true))).toEqual(['profile', 'profile', 'guest']);
  });

  it('seats at least two players at snakes, with the bot only when alone or asked', () => {
    expect(buildSeats('snakes', anna, [], 0, false)).toHaveLength(2);
    expect(kinds(buildSeats('snakes', anna, [], 1, false))).toEqual(['profile', 'guest']);
    expect(kinds(buildSeats('snakes', anna, [bruno], 0, false))).toEqual(['profile', 'profile']);
    expect(kinds(buildSeats('snakes', anna, [bruno], 1, true))).toEqual(['profile', 'profile', 'guest', 'bot']);
  });

  it('stops at four seats', () => {
    const seats = buildSeats('snakes', anna, [bruno, carla, dario, elena], 2, true);

    const profileIds = seats.map((seat) => seat.kind === 'profile' && seat.profileId);
    expect(profileIds).toEqual([anna.id, bruno.id, carla.id, dario.id]);
    expect(kinds(buildSeats('snakes', anna, [bruno], 5, true))).toEqual(['profile', 'profile', 'guest', 'guest']);
  });

  it('gives different avatars to guests', () => {
    const seats = buildSeats('snakes', anna, [], 2, true);

    expect(seats.map((seat) => seat.avatar)).toEqual(['cat', 'cow', 'dragon', 'rabbit']);
  });
});

describe('seatName', () => {
  it('names profiles, guests and the bot, and falls back to the avatar of a missing profile', () => {
    const seats = buildSeats('snakes', anna, [bruno], 1, true);

    expect(seats.map((_, index) => seatName(seats, index, [anna]))).toEqual([
      'Anna',
      AVATAR_NAMES.cat,
      TEXT.guest,
      TEXT.robot,
    ]);
  });

  it('numbers two guests', () => {
    const seats = buildSeats('snakes', anna, [], 2, false);

    expect([1, 2].map((index) => seatName(seats, index, [anna]))).toEqual([`${TEXT.guest} 1`, `${TEXT.guest} 2`]);
  });
});
