import { act, render, screen } from '@testing-library/preact';
import { useLayoutEffect } from 'preact/hooks';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppData } from './model';
import { DATA_KEY } from './storage';
import { createStore, type AppStore } from './store';
import { StoreContext, useAppData, useStore } from './store-context';

const mute = (data: AppData): AppData => ({ ...data, settings: { ...data.settings, muted: true } });

function SoundStatus() {
  const data = useAppData();
  const store = useStore();
  return (
    <p>
      {data.settings.muted ? 'muted' : 'audible'}, {store.problem()}
    </p>
  );
}

function renderInStore(store: AppStore, children = <SoundStatus />) {
  return render(<StoreContext.Provider value={store}>{children}</StoreContext.Provider>);
}

afterEach(() => {
  localStorage.clear();
});

describe('useStore', () => {
  it('returns the store of the provider', () => {
    const store = createStore(null);
    let received: AppStore | undefined;
    function Probe() {
      received = useStore();
      return null;
    }

    renderInStore(store, <Probe />);

    expect(received).toBe(store);
  });

  it('throws a clear error outside a provider', () => {
    expect(() => render(<SoundStatus />)).toThrow('StoreContext provider');
  });
});

describe('useAppData', () => {
  it('renders again when the store changes', () => {
    const store = createStore(localStorage);
    renderInStore(store);

    act(() => store.update(mute));

    expect(screen.getByText('muted, none')).toBeDefined();
  });

  it('renders again when only the problem changes', () => {
    renderInStore(createStore(localStorage));

    act(() => {
      localStorage.setItem(DATA_KEY, 'broken');
      window.dispatchEvent(new StorageEvent('storage', { key: DATA_KEY, storageArea: localStorage }));
    });

    expect(screen.getByText('audible, unreadable')).toBeDefined();
  });

  it('does not miss a change made between render and subscription', () => {
    const store = createStore(localStorage);
    function MuteOnMount() {
      useLayoutEffect(() => store.update(mute), []);
      return null;
    }
    function Screen() {
      const data = useAppData();
      return (
        <>
          <p>{data.settings.muted ? 'muted' : 'audible'}</p>
          <MuteOnMount />
        </>
      );
    }

    renderInStore(store, <Screen />);

    expect(screen.getByText('muted')).toBeDefined();
  });

  it('unsubscribes on unmount', () => {
    const store = createStore(null);
    const unsubscribe = vi.fn();
    const subscribe = vi.spyOn(store, 'subscribe').mockReturnValue(unsubscribe);
    const { unmount } = renderInStore(store);

    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(unsubscribe).not.toHaveBeenCalled();
    unmount();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
