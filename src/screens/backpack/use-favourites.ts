import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ItemId, Slots } from '../../data/model';
import { replaceSlot, swapSlots, toggleFavourite } from './slots';

const DOUBLE_TAP_MS = 400;

/**
 * Taps on the items and on the six places. A tap on an item gives or takes its heart; with a full box the item is left
 * `waiting` for the place to change. A tap on a filled place takes it in hand (`held`) and the next place swaps with it,
 * while an empty one with nothing in hand calls `onEmptySlot`. `cancel`, also called by Escape, drops what is waiting
 * or held. `onChange` applies a change to the saved places.
 */
export function useFavourites(
  slots: Slots,
  onChange: (change: (slots: Slots) => Slots) => void,
  onEmptySlot: () => void,
) {
  const [pick, setPick] = useState<ItemId | number | null>(null);
  const lastItemTap = useRef<{ item: ItemId; at: number } | null>(null);
  const waiting = typeof pick === 'string' ? pick : null;
  const held = typeof pick === 'number' ? pick : null;

  function cancel() {
    setPick(null);
  }

  useLayoutEffect(() => {
    function cancelOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setPick(null);
    }
    document.addEventListener('keydown', cancelOnEscape);
    return () => document.removeEventListener('keydown', cancelOnEscape);
  }, []);

  function tapItem(item: ItemId) {
    const now = performance.now();
    const last = lastItemTap.current;
    if (last?.item === item && now - last.at < DOUBLE_TAP_MS) return;
    lastItemTap.current = { item, at: now };

    if (waiting === item) return cancel();
    if (toggleFavourite(slots, item).status === 'full') return setPick(item);
    onChange((current) => toggleFavourite(current, item).slots);
    cancel();
  }

  function tapSlot(index: number) {
    if (waiting !== null) {
      onChange((current) => (current.includes(waiting) ? current : replaceSlot(current, index, waiting)));
    } else if (held === null) {
      if (slots[index]) setPick(index);
      else onEmptySlot();
      return;
    } else if (held !== index) {
      onChange((current) => swapSlots(current, held, index));
    }
    cancel();
  }

  return { waiting, held, tapItem, tapSlot, cancel };
}
