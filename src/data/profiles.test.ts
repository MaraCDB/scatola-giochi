import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyAppData, type AppData } from './model';
import { addProfile, createProfile, lidStyle, updateProfile } from './profiles';
import { upgradeAndValidate } from './validate';

const now = new Date('2026-12-25T10:00:00.000Z');

function create(name = 'Sofia') {
  return createProfile({ name, avatar: 'cat', startStyle: 'cardboard' }, now);
}

function createFullData(): AppData {
  return ['a', 'b', 'c', 'd', 'e', 'f'].reduce((data, name) => addProfile(data, create(name)), emptyAppData());
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createProfile', () => {
  it('starts with the die in the first slot', () => {
    expect(create()).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{32}$/),
      name: 'Sofia',
      avatar: 'cat',
      pawn: 'wood-cat',
      startStyle: 'cardboard',
      secondStyle: null,
      boxStyle: 'cardboard',
      frame: 'plain',
      background: 'plain',
      slots: ['die', null, null, null, null, null],
      stars: 0,
      celebratedLevel: 1,
      celebratedRewards: [],
      savedGames: { snakes: null, goose: null, memory: null },
      createdAt: '2026-12-25T10:00:00.000Z',
    });
  });

  it('starts with the pawn of the chosen avatar', () => {
    expect(createProfile({ name: 'Sofia', avatar: 'cow', startStyle: 'tin' }, now).pawn).toBe('wood-cow');
  });

  it('creates a profile that passes validation', () => {
    expect(upgradeAndValidate(addProfile(emptyAppData(), create())).status).toBe('ok');
  });

  it('gives each profile its own id without randomUUID', () => {
    const randomUuid = vi.spyOn(crypto, 'randomUUID');

    expect(create().id).not.toBe(create().id);
    expect(randomUuid).not.toHaveBeenCalled();
  });

  it('trims the name', () => {
    expect(create('  Sofia \t').name).toBe('Sofia');
    expect(create(` ${'a'.repeat(20)} `).name).toBe('a'.repeat(20));
  });

  it.each(['', '   ', 'a'.repeat(21)])('refuses the name "%s"', (name) => {
    expect(() => create(name)).toThrow(RangeError);
  });
});

describe('addProfile', () => {
  it('adds a profile without changing the input', () => {
    const data = emptyAppData();
    const profile = create();

    expect(addProfile(data, profile).profiles).toEqual([profile]);
    expect(data.profiles).toEqual([]);
  });

  it('refuses a seventh profile', () => {
    const data = createFullData();

    expect(addProfile(data, create('g'))).toBe(data);
    expect(data.profiles).toHaveLength(6);
  });
});

describe('lidStyle', () => {
  const anna = create('Anna');
  const bruno = { ...create('Bruno'), boxStyle: 'print' as const };

  it('is the style of the last child who played', () => {
    expect(lidStyle({ ...emptyAppData(), profiles: [anna, bruno], lastProfileId: bruno.id })).toBe('print');
  });

  it.each([undefined, 'deleted'])('falls back to the first child when the last one is %s', (lastProfileId) => {
    expect(lidStyle({ ...emptyAppData(), profiles: [anna, bruno], lastProfileId })).toBe('cardboard');
  });

  it('is tin without children', () => {
    expect(lidStyle(emptyAppData())).toBe('tin');
  });
});

describe('updateProfile', () => {
  it('changes only the profile with the id, without changing the input', () => {
    const data = createFullData();
    const [first, second] = data.profiles;

    const updated = updateProfile(data, second.id, (profile) => ({ ...profile, stars: 5 }));

    expect(updated.profiles[1].stars).toBe(5);
    expect(updated.profiles[0]).toBe(first);
    expect(updated.profiles).toHaveLength(6);
    expect(second.stars).toBe(0);
  });

  it('returns the same data for an unknown id', () => {
    const data = createFullData();

    expect(updateProfile(data, 'unknown', (profile) => ({ ...profile, stars: 5 }))).toBe(data);
  });

  it('returns the same data when the change keeps the profile', () => {
    const data = createFullData();

    expect(updateProfile(data, data.profiles[0].id, (profile) => profile)).toBe(data);
  });
});
