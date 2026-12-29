import { useLayoutEffect, useRef } from 'preact/hooks';
import { ITEM_NAMES, TEXT } from '../../content/text.it';
import type { BackgroundId, ItemId, Slots } from '../../data/model';
import { Artwork } from '../../ui/Artwork';
import { backgroundAttributes } from '../../ui/BoxFrame';
import { Icon } from '../../ui/Icon';
import { useSlotDrag } from './use-slot-drag';

type SlotGridProps = {
  slots: Slots;
  background: BackgroundId;
  held: number | null;
  isWaiting: boolean;
  onPress(index: number): void;
  onDragStart(): void;
  onDrop(from: number, to: number): void;
};

function DragPicture({ item, x, y }: { item: ItemId; x: number; y: number }) {
  const picture = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = picture.current!;
    const origin = element.parentElement!.getBoundingClientRect();
    element.style.left = `${x - origin.left}px`;
    element.style.top = `${y - origin.top}px`;
  }, [x, y]);

  return (
    <div class="drag-layer">
      <span ref={picture} class="drag-picture">
        <Artwork kind="item" id={item} />
      </span>
    </div>
  );
}

/**
 * The six favourite places as buttons on the chosen background. A filled place can be dragged onto another one, and a
 * change of the places while dragging cancels the drag. While an item waits for a place they all wobble and no drag
 * starts.
 */
export function SlotGrid({ slots, background, held, isWaiting, onPress, onDragStart, onDrop }: SlotGridProps) {
  const { dragged, slotHandlers, cancel } = useSlotDrag(onDrop, onDragStart);
  const draggedItem = dragged && slots[dragged.index];

  useLayoutEffect(() => cancel, [slots.join()]);

  function dragRole(index: number) {
    if (!dragged) return undefined;
    if (dragged.index === index) return 'from';
    return dragged.over === index ? 'over' : undefined;
  }

  return (
    <>
      <div class="backpack-slots" data-waiting={isWaiting || undefined} {...backgroundAttributes(background)}>
        {slots.map((itemId, index) => {
          const { onPointerDown, ...handlers } = slotHandlers(index);
          return (
            <button
              key={index}
              type="button"
              class="slot"
              data-slot={index}
              data-drag={dragRole(index)}
              aria-label={itemId ? ITEM_NAMES[itemId] : TEXT.emptySlot}
              aria-pressed={itemId ? held === index : undefined}
              onClick={() => onPress(index)}
              onPointerDown={itemId && !isWaiting ? onPointerDown : undefined}
              {...handlers}
            >
              {itemId && dragged?.index !== index ? <Artwork kind="item" id={itemId} /> : <Icon name="plus" />}
            </button>
          );
        })}
      </div>
      {dragged && draggedItem && <DragPicture item={draggedItem} x={dragged.x} y={dragged.y} />}
    </>
  );
}
