import { describe, expect, it } from 'vitest';
import type { Slots } from '../../data/model';
import { replaceSlot, swapSlots, toggleFavourite } from './slots';

const WITH_ROOM: Slots = ['die', null, 'cat', null, null, null];
const FULL: Slots = ['die', 'cat', 'yarn', 'cow', 'dragon', 'crown'];

describe('toggleFavourite', () => {
  it('fills the first free slot', () => {
    expect(toggleFavourite(WITH_ROOM, 'yarn')).toEqual({
      status: 'changed',
      slots: ['die', 'yarn', 'cat', null, null, null],
    });
  });

  it('removes the heart', () => {
    expect(toggleFavourite(FULL, 'yarn')).toEqual({
      status: 'changed',
      slots: ['die', 'cat', null, 'cow', 'dragon', 'crown'],
    });
  });

  it('reports a full box without changing it', () => {
    const result = toggleFavourite(FULL, 'rocket');

    expect(result.status).toBe('full');
    expect(result.slots).toBe(FULL);
  });
});

describe('replaceSlot', () => {
  it('replaces the touched item', () => {
    expect(replaceSlot(FULL, 2, 'rocket')).toEqual(['die', 'cat', 'rocket', 'cow', 'dragon', 'crown']);
    expect(FULL[2]).toBe('yarn');
  });
});

describe('swapSlots', () => {
  it('moves into an empty slot', () => {
    expect(swapSlots(WITH_ROOM, 0, 3)).toEqual([null, null, 'cat', 'die', null, null]);
    expect(WITH_ROOM[0]).toBe('die');
  });

  it('swaps two items', () => {
    expect(swapSlots(FULL, 0, 5)).toEqual(['crown', 'cat', 'yarn', 'cow', 'dragon', 'die']);
    expect(FULL[0]).toBe('die');
  });
});
