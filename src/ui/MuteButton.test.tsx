import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { TEXT } from '../content/text.it';
import { DATA_KEY } from '../data/storage';
import { createStore } from '../data/store';
import { StoreContext } from '../data/store-context';
import { saveData } from '../test/render-app';
import { MuteButton } from './MuteButton';

function renderButton(isLeftoverTap = () => false) {
  const store = createStore(localStorage);
  render(
    <StoreContext.Provider value={store}>
      <MuteButton isLeftoverTap={isLeftoverTap} />
    </StoreContext.Provider>,
  );
  return store;
}

const savedSettings = () => JSON.parse(localStorage.getItem(DATA_KEY)!).settings;

describe('MuteButton', () => {
  afterEach(() => localStorage.clear());

  it('saves the mute choice', async () => {
    const store = renderButton();

    await fireEvent.click(screen.getByRole('button', { name: TEXT.muteSound }));
    expect(store.get().settings.muted).toBe(true);
    expect(savedSettings().muted).toBe(true);

    await fireEvent.click(screen.getByRole('button', { name: TEXT.unmuteSound }));
    expect(savedSettings().muted).toBe(false);
  });

  it('shows the choice made in another tab', async () => {
    renderButton();
    saveData({ settings: { muted: true, volume: 0.7 } });

    await act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: DATA_KEY, storageArea: localStorage }));
    });

    expect(screen.getByRole('button', { name: TEXT.unmuteSound })).toBeDefined();
  });

  it('ignores the leftover tap of the previous view', async () => {
    const store = renderButton(() => true);

    await fireEvent.click(screen.getByRole('button', { name: TEXT.muteSound }));

    expect(store.get().settings.muted).toBe(false);
  });
});
