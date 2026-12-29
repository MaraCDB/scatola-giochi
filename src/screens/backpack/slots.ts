import type { ItemId, Slots } from '../../data/model';

/**
 * Slots with an item in one place instead of what was there.
 */
export function replaceSlot(slots: Slots, index: number, item: ItemId): Slots {
  return slots.map((current, position) => (position === index ? item : current));
}

/**
 * Slots with the content of two places exchanged, empty ones included.
 */
export function swapSlots(slots: Slots, from: number, to: number): Slots {
  return slots.map((current, position) => {
    if (position === from) return slots[to];
    return position === to ? slots[from] : current;
  });
}

/**
 * Takes an item out of the favourites or puts it in the first free place. A full box is reported and left as it is.
 */
export function toggleFavourite(slots: Slots, item: ItemId): { status: 'changed' | 'full'; slots: Slots } {
  if (slots.includes(item)) {
    return { status: 'changed', slots: slots.map((current) => (current === item ? null : current)) };
  }
  const free = slots.indexOf(null);
  return free < 0 ? { status: 'full', slots } : { status: 'changed', slots: replaceSlot(slots, free, item) };
}
