import { act, fireEvent, render } from '@testing-library/preact';
import { useState } from 'preact/hooks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ITEM_NAMES } from '../../content/text.it';
import type { Slots } from '../../data/model';
import { SlotGrid } from './SlotGrid';
import { swapSlots } from './slots';

const INITIAL: Slots = ['die', 'cat', null, null, null, null];
const PLACE_WIDTH = 100;

const places = () => [...document.querySelectorAll<HTMLButtonElement>('.backpack-slots > .slot')];
const picture = () => document.querySelector('.drag-picture');
const over = (index: number) => ({ clientX: index * PLACE_WIDTH + 50, clientY: 50 });
const outside = { clientX: 50, clientY: 500 };

function setup() {
  const onPress = vi.fn();
  const onDrop = vi.fn();
  const onDragStart = vi.fn();
  let slots = INITIAL;
  let replaceSlots: (next: Slots) => void = () => {};

  function Box() {
    const [current, setCurrent] = useState(INITIAL);
    slots = current;
    replaceSlots = setCurrent;
    return (
      <SlotGrid
        slots={current}
        background="plain"
        held={null}
        isWaiting={false}
        onPress={onPress}
        onDragStart={onDragStart}
        onDrop={(from, to) => {
          onDrop(from, to);
          setCurrent((before) => swapSlots(before, from, to));
        }}
      />
    );
  }

  const view = render(<Box />);
  const down = (index: number, pointerId = 1, button = 0) =>
    fireEvent.pointerDown(places()[index], { pointerId, button, ...over(index) });
  const move = (index: number, point: { clientX: number; clientY: number }, pointerId = 1) =>
    fireEvent.pointerMove(places()[index], { pointerId, ...point });
  const up = (index: number, point: { clientX: number; clientY: number }, pointerId = 1) =>
    fireEvent.pointerUp(places()[index], { pointerId, ...point });
  const click = (index: number) => fireEvent.click(places()[index], { detail: 1 });
  const drag = async (from: number, point: { clientX: number; clientY: number }) => {
    await down(from);
    await move(from, point);
    await up(from, point);
    await click(from);
  };

  return {
    ...view,
    onPress,
    onDrop,
    onDragStart,
    down,
    move,
    up,
    click,
    drag,
    slots: () => slots,
    replaceSlots: (next: Slots) => act(() => replaceSlots(next)),
  };
}

describe('useSlotDrag', () => {
  beforeEach(() => {
    HTMLElement.prototype.setPointerCapture = vi.fn();
    document.elementFromPoint = (x, y) => (y < PLACE_WIDTH ? (places()[Math.floor(x / PLACE_WIDTH)] ?? null) : null);
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it('treats a movement under 8 px as a tap', async () => {
    const { down, move, up, click, onPress, onDrop, onDragStart } = setup();
    await down(0);
    await move(0, { clientX: over(0).clientX + 5, clientY: over(0).clientY + 5 });

    expect(picture()).toBeNull();

    await up(0, over(0));
    await click(0);

    expect(onPress).toHaveBeenCalledExactlyOnceWith(0);
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('swaps on drop', async () => {
    const { down, move, up, onDrop, onDragStart, slots } = setup();
    await down(0);
    await move(0, over(1));

    expect(onDragStart).toHaveBeenCalledOnce();
    expect(picture()).not.toBeNull();
    expect(places()[0].dataset.drag).toBe('from');
    expect(places()[0].querySelector('.artwork')).toBeNull();
    expect(places()[1].dataset.drag).toBe('over');

    await up(0, over(1));

    expect(onDrop).toHaveBeenCalledExactlyOnceWith(0, 1);
    expect(slots()).toEqual(['cat', 'die', null, null, null, null]);
    expect(picture()).toBeNull();
    expect(places().some((place) => place.dataset.drag)).toBe(false);
  });

  it('moves into an empty slot', async () => {
    const { drag, slots } = setup();
    await drag(0, over(5));

    expect(slots()).toEqual([null, 'cat', null, null, null, 'die']);
    expect(places()[5].getAttribute('aria-label')).toBe(ITEM_NAMES.die);
  });

  it('changes nothing when dropped outside', async () => {
    const { drag, onDrop, slots } = setup();
    await drag(0, outside);
    await drag(0, { clientX: over(0).clientX + 20, clientY: over(0).clientY });

    expect(onDrop).not.toHaveBeenCalled();
    expect(slots()).toEqual(INITIAL);
    expect(picture()).toBeNull();
  });

  it('restores the slots when the drag is cancelled', async () => {
    const { down, move, up, onDrop, replaceSlots, unmount } = setup();
    const cancellations = [
      () => fireEvent.pointerCancel(places()[0], { pointerId: 1 }),
      () => fireEvent.lostPointerCapture(places()[0], { pointerId: 1 }),
      () => fireEvent.keyDown(document.body, { key: 'Escape' }),
      () => replaceSlots(['die', 'cat', 'yarn', null, null, null]),
    ];

    for (const cancel of cancellations) {
      await down(0);
      await move(0, over(1));
      await cancel();

      expect(picture()).toBeNull();
      expect(places()[0].querySelector('.artwork')).not.toBeNull();
      expect(places().some((place) => place.dataset.drag)).toBe(false);

      await up(0, over(1));
    }

    await down(0);
    await move(0, over(1));
    unmount();

    expect(onDrop).not.toHaveBeenCalled();
  });

  it('ignores a second finger', async () => {
    const { down, move, up, onDrop, slots } = setup();
    await down(0);
    await move(0, over(3));
    await down(1, 2);
    await move(1, over(4), 2);
    await up(1, over(4), 2);

    expect(onDrop).not.toHaveBeenCalled();
    expect(places()[3].dataset.drag).toBe('over');

    await up(0, over(3));

    expect(slots()).toEqual([null, 'cat', null, 'die', null, null]);
  });

  it('starts only with the main button on a filled place', async () => {
    const { down, move } = setup();
    await down(0, 1, 2);
    await move(0, over(1));

    expect(picture()).toBeNull();

    await down(2);
    await move(2, over(1));

    expect(picture()).toBeNull();
  });

  it('does not tap after a drag', async () => {
    const { down, move, up, click, drag, onPress } = setup();
    await drag(0, over(1));
    await down(0);
    await move(0, over(1));
    await fireEvent.keyDown(document.body, { key: 'Escape' });
    await up(0, over(0));
    await click(0);

    expect(onPress).not.toHaveBeenCalled();

    const dragWithoutClick = async () => {
      await down(0);
      await move(0, outside);
      await up(0, outside);
    };
    await dragWithoutClick();
    await down(2);
    await click(2);
    await dragWithoutClick();
    await fireEvent.click(places()[3]);

    expect(onPress.mock.calls).toEqual([[2], [3]]);
  });
});
