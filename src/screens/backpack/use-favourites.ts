import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ItemId, Slots } from '../../data/model';
import { replaceSlot, swapSlots, toggleFavourite } from './slots';

const DOUBLE_TAP_MS = 400;

/**
 * Taps on the items and on the six places, where a double tap counts once. A tap on an item gives or takes its heart;
 * with a full box the item is left `waiting` for the place to change, and a tap on it or on an item with a heart only
 * drops the wait. A tap on a filled place takes it in hand (`held`, as long as it keeps the same item) and the next
 * place swaps with it, while an empty one with nothing in hand calls `onEmptySlot`. `cancel`, also called by Escape,
 * drops what is waiting or held. `onChange` applies a change to the saved places.
 */
export function useFavourites(
  slots: Slots,
  onChange: (change: (slots: Slots) => Slots) => void,
  onEmptySlot: () => void,
) {
  const [pick, setPick] = useState<ItemId | { index: number; item: ItemId } | null>(null);
  const lastTap = useRef<{ target: ItemId | number; at: number } | null>(null);
  const waiting = typeof pick === 'string' ? pick : null;
  const held = typeof pick === 'object' && pick && slots[pick.index] === pick.item ? pick.index : null;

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

  function isDoubleTap(target: ItemId | number) {
    const now = performance.now();
    const last = lastTap.current;
    if (last?.target === target && now - last.at < DOUBLE_TAP_MS) return true;
    lastTap.current = { target, at: now };
    return false;
  }

  function tapItem(item: ItemId) {
    if (isDoubleTap(item)) return;
    if (waiting !== null && (waiting === item || slots.includes(item))) return cancel();
    if (toggleFavourite(slots, item).status === 'full') return setPick(item);
    onChange((current) => toggleFavourite(current, item).slots);
    cancel();
  }

  function tapSlot(index: number) {
    if (isDoubleTap(index)) return;
    if (waiting !== null) {
      onChange((current) => (current.includes(waiting) ? current : replaceSlot(current, index, waiting)));
    } else if (held === null) {
      const item = slots[index];
      if (item) return setPick({ index, item });
      onEmptySlot();
    } else if (held !== index) {
      onChange((current) => swapSlots(current, held, index));
    }
    cancel();
  }

  return { waiting, held, tapItem, tapSlot, cancel };
}
