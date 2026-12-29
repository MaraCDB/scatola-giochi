import { ITEM_NAMES, TEXT } from '../../content/text.it';
import type { BackgroundId, Slots } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { backgroundAttributes } from '../../ui/BoxFrame';
import { Icon } from '../../ui/Icon';

type SlotGridProps = {
  slots: Slots;
  background: BackgroundId;
  held: number | null;
  isWaiting: boolean;
  onPress(index: number): void;
};

/**
 * The six favourite places as buttons on the chosen background. While an item waits for a place they all wobble.
 */
export function SlotGrid({ slots, background, held, isWaiting, onPress }: SlotGridProps) {
  return (
    <div class="backpack-slots" data-waiting={isWaiting || undefined} {...backgroundAttributes(background)}>
      {slots.map((itemId, index) => (
        <button
          key={index}
          type="button"
          class="slot"
          aria-label={itemId ? ITEM_NAMES[itemId] : TEXT.emptySlot}
          aria-pressed={itemId ? held === index : undefined}
          onClick={() => onPress(index)}
        >
          {itemId ? <Artwork kind="item" id={itemId} /> : <Icon name="plus" />}
        </button>
      ))}
    </div>
  );
}
