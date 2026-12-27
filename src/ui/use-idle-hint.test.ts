import { act, cleanup, fireEvent, render } from '@testing-library/preact';
import { h } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PauseContext } from './pause';
import { useIdleHint } from './use-idle-hint';

function Probe({ enabled }: { enabled: boolean }) {
  return h('p', null, useIdleHint(enabled) ? 'shown' : 'hidden');
}

const wait = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

describe('useIdleHint', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows the hint once the delay has passed', async () => {
    const { container } = render(h(Probe, { enabled: true }));

    await wait(4999);
    expect(container.textContent).toBe('hidden');
    await wait(1);

    expect(container.textContent).toBe('shown');
  });

  it.each([
    ['a touch', () => fireEvent.pointerDown(document.body)],
    ['a key', () => fireEvent.keyDown(document.body, { key: 'Tab' })],
  ])('hides it on %s and counts again', async (_, interrupt) => {
    const { container } = render(h(Probe, { enabled: true }));
    await wait(5000);

    await act(() => {
      interrupt();
    });
    expect(container.textContent).toBe('hidden');
    await wait(5000);

    expect(container.textContent).toBe('shown');
  });

  it('stays hidden while off and starts from zero when on again', async () => {
    const { container, rerender } = render(h(Probe, { enabled: true }));
    await wait(5000);

    await act(() => rerender(h(Probe, { enabled: false })));
    await wait(10000);
    expect(container.textContent).toBe('hidden');
    await act(() => rerender(h(Probe, { enabled: true })));

    expect(container.textContent).toBe('hidden');
  });

  it('does not count while paused and starts from zero after', async () => {
    const view = (isPaused: boolean) =>
      h(PauseContext.Provider, { value: isPaused }, h(Probe, { enabled: true }));
    const { container, rerender } = render(view(false));
    await wait(3000);

    await act(() => rerender(view(true)));
    await wait(10000);
    expect(container.textContent).toBe('hidden');
    await act(() => rerender(view(false)));
    await wait(4999);
    expect(container.textContent).toBe('hidden');
    await wait(1);

    expect(container.textContent).toBe('shown');
  });

  it('leaves no timer behind', () => {
    render(h(Probe, { enabled: true }));

    cleanup();

    expect(vi.getTimerCount()).toBe(0);
  });
});
