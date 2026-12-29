import type { ButtonHTMLAttributes } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

const DRAG_START_PX = 8;

type Gesture = { pointerId: number; from: number; startX: number; startY: number; isDragging: boolean };
type Dragged = { index: number; x: number; y: number; over: number | null };
type SlotHandlers = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onLostPointerCapture' | 'onClickCapture'
>;

function findSlotIndex(x: number, y: number) {
  const slot = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-slot]');
  return slot ? Number(slot.dataset.slot) : null;
}

/**
 * Drags the content of one of the places marked with `data-slot` onto another, one pointer at a time. A movement under
 * 8 px stays a tap. `onStart` is called when a drag begins and `onDrop` when it ends over a different place. `cancel`,
 * also called by Escape, forgets the gesture. `dragged` holds the origin, the pointer position and the place under it.
 */
export function useSlotDrag(onDrop: (from: number, to: number) => void, onStart: () => void) {
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const swallowsClick = useRef(false);

  function cancel() {
    if (gesture.current?.isDragging) swallowsClick.current = true;
    gesture.current = null;
    setDragged(null);
  }

  useLayoutEffect(() => {
    function cancelOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') cancel();
    }
    function forgetLastDrag() {
      swallowsClick.current = false;
    }
    document.addEventListener('keydown', cancelOnEscape);
    document.addEventListener('pointerdown', forgetLastDrag, true);
    return () => {
      document.removeEventListener('keydown', cancelOnEscape);
      document.removeEventListener('pointerdown', forgetLastDrag, true);
    };
  }, []);

  const isTracked = (event: PointerEvent) => gesture.current?.pointerId === event.pointerId;

  function slotHandlers(index: number): SlotHandlers {
    return {
      onPointerDown(event) {
        if (gesture.current || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const { pointerId, clientX, clientY } = event;
        gesture.current = { pointerId, from: index, startX: clientX, startY: clientY, isDragging: false };
      },
      onPointerMove(event) {
        const current = gesture.current;
        if (!current || !isTracked(event)) return;
        const { clientX: x, clientY: y } = event;
        if (!current.isDragging) {
          if (Math.hypot(x - current.startX, y - current.startY) < DRAG_START_PX) return;
          current.isDragging = true;
          onStart();
        }
        setDragged({ index: current.from, x, y, over: findSlotIndex(x, y) });
      },
      onPointerUp(event) {
        const current = gesture.current;
        if (!current || !isTracked(event)) return;
        if (current.isDragging) {
          const to = findSlotIndex(event.clientX, event.clientY);
          if (to !== null && to !== current.from) onDrop(current.from, to);
        }
        cancel();
      },
      onPointerCancel(event) {
        if (isTracked(event)) cancel();
      },
      onLostPointerCapture(event) {
        if (isTracked(event)) cancel();
      },
      onClickCapture(event) {
        if (swallowsClick.current && event.detail > 0) event.stopImmediatePropagation();
        swallowsClick.current = false;
      },
    };
  }

  return { dragged, slotHandlers, cancel };
}
