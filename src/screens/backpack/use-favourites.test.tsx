import { act, renderHook } from '@testing-library/preact';
import { useState } from 'preact/hooks';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ItemId, Slots } from '../../data/model';
import { useFavourites } from './use-favourites';

const FULL: ItemId[] = ['die', 'cat', 'yarn', 'cow', 'dragon', 'crown'];

function setup(...filled: ItemId[]) {
  let time = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => time);
  const onEmptySlot = vi.fn();
  const view = renderHook(() => {
    const [slots, setSlots] = useState<Slots>(() => Array.from({ length: 6 }, (_, index) => filled[index] ?? null));
    return { slots, setSlots, ...useFavourites(slots, setSlots, onEmptySlot) };
  });
  const now = () => view.result.current;
  const tapItem = (item: ItemId, after = 1000) =>
    act(() => {
      time += after;
      now().tapItem(item);
    });
  const tapSlot = (index: number, after = 1000) =>
    act(() => {
      time += after;
      now().tapSlot(index);
    });
  return { now, tapItem, tapSlot, onEmptySlot };
}

describe('useFavourites', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fills the first free slot from a heart', async () => {
    const { now, tapItem } = setup('die');
    await tapItem('cat');

    expect(now().slots).toEqual(['die', 'cat', null, null, null, null]);
    expect(now().waiting).toBeNull();
  });

  it('removes the heart', async () => {
    const { now, tapItem } = setup('die', 'cat');
    await tapItem('die');

    expect(now().slots).toEqual([null, 'cat', null, null, null, null]);
  });

  it('waits when the box is full and replaces the touched slot', async () => {
    const { now, tapItem, tapSlot } = setup(...FULL);
    await tapItem('rocket');

    expect(now().waiting).toBe('rocket');
    expect(now().slots).toEqual(FULL);

    await tapSlot(2);

    expect(now().slots).toEqual(['die', 'cat', 'rocket', 'cow', 'dragon', 'crown']);
    expect(now().waiting).toBeNull();
    expect(now().held).toBeNull();
  });

  it('lets another item take over the wait', async () => {
    const { now, tapItem } = setup(...FULL);
    await tapItem('rocket');
    await tapItem('fish');

    expect(now().waiting).toBe('fish');

    await tapItem('fish');

    expect(now().waiting).toBeNull();

    await tapItem('fish');
    await tapItem('die');

    expect(now().waiting).toBeNull();
    expect(now().slots).toEqual(FULL);
  });

  it('never puts the waiting item in two places', async () => {
    const { now, tapItem, tapSlot } = setup(...FULL);
    await tapItem('rocket');
    const elsewhere: Slots = ['rocket', ...FULL.slice(1)];
    await act(() => now().setSlots(elsewhere));
    await tapSlot(3);

    expect(now().slots).toEqual(elsewhere);
  });

  it('swaps with two taps', async () => {
    const { now, tapItem, tapSlot } = setup(...FULL);
    await tapSlot(0);

    expect(now().held).toBe(0);

    await tapSlot(4);

    expect(now().slots).toEqual(['dragon', 'cat', 'yarn', 'cow', 'die', 'crown']);
    expect(now().held).toBeNull();

    await tapSlot(1);
    await tapSlot(1);

    expect(now().held).toBeNull();
    expect(now().slots).toEqual(['dragon', 'cat', 'yarn', 'cow', 'die', 'crown']);

    await tapSlot(1);
    await tapItem('rocket');

    expect(now().held).toBeNull();
    expect(now().waiting).toBe('rocket');
  });

  it('moves into an empty slot', async () => {
    const { now, tapSlot, onEmptySlot } = setup('die');
    await tapSlot(0);
    await tapSlot(5);

    expect(now().slots).toEqual([null, null, null, null, null, 'die']);
    expect(onEmptySlot).not.toHaveBeenCalled();
  });

  it('goes to the items from an empty slot', async () => {
    const { now, tapSlot, onEmptySlot } = setup('die');
    await tapSlot(3);

    expect(onEmptySlot).toHaveBeenCalledOnce();
    expect(now().held).toBeNull();
    expect(now().slots).toEqual(['die', null, null, null, null, null]);
  });

  it('forgets the place in hand when its item changes', async () => {
    const { now, tapSlot } = setup(...FULL);
    await tapSlot(0);
    const elsewhere: Slots = ['rocket', ...FULL.slice(1)];
    await act(() => now().setSlots(elsewhere));

    expect(now().held).toBeNull();

    await tapSlot(1);

    expect(now().held).toBe(1);
    expect(now().slots).toEqual(elsewhere);
  });

  it('counts a double tap on a place once', async () => {
    const { now, tapItem, tapSlot } = setup(...FULL);
    await tapItem('rocket');
    await tapSlot(2);
    await tapSlot(2, 300);

    expect(now().slots).toEqual(['die', 'cat', 'rocket', 'cow', 'dragon', 'crown']);
    expect(now().held).toBeNull();

    await tapSlot(4);
    await tapSlot(4, 300);

    expect(now().held).toBe(4);

    await tapSlot(4, 200);

    expect(now().held).toBeNull();
  });

  it('counts a double tap once', async () => {
    const { now, tapItem } = setup();
    await tapItem('cat');
    await tapItem('cat', 300);

    expect(now().slots[0]).toBe('cat');

    await tapItem('cat', 200);

    expect(now().slots[0]).toBeNull();
  });
});
