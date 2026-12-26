import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_NAMES, STYLE_NAMES, TEXT } from '../content/text.it';
import { MAX_NAME_LENGTH } from '../data/model';
import { DATA_KEY } from '../data/storage';
import { makeProfiles, renderApp, saveData } from '../test/render-app';

let clock = 0;

function press(name: string) {
  clock += 1000;
  return fireEvent.click(screen.getByRole('button', { name }));
}

async function enterName(name: string) {
  await fireEvent.input(screen.getByLabelText(TEXT.nameLabel), { target: { value: name } });
  await press(TEXT.next);
}

describe('FirstRun', () => {
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockImplementation(() => clock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('creates a profile in three steps', async () => {
    const { store } = renderApp();

    await enterName('  Anna ');
    await press(AVATAR_NAMES.cow);
    await press(STYLE_NAMES.print);

    expect(store.get().profiles).toMatchObject([{ name: 'Anna', avatar: 'cow', startStyle: 'print' }]);
    expect(screen.getByRole('heading', { name: 'Anna' })).toBeDefined();
    expect(window.history.state).toMatchObject({ screen: { name: 'box' }, profileId: store.get().profiles[0].id });
  });

  it('does not continue with an empty name', async () => {
    renderApp();
    expect(screen.getByLabelText<HTMLInputElement>(TEXT.nameLabel).maxLength).toBe(MAX_NAME_LENGTH);

    await enterName('   ');

    expect(screen.getByRole('alert').textContent).toBe(TEXT.emptyName);
    expect(screen.queryByRole('button', { name: AVATAR_NAMES.cat })).toBeNull();
  });

  it('creates one profile from a double tap on a box', async () => {
    const { store } = renderApp();
    await enterName('Anna');
    await press(AVATAR_NAMES.cat);
    clock += 1000;
    const box = screen.getByRole('button', { name: STYLE_NAMES.tin });

    box.click();
    box.click();

    expect(store.get().profiles).toHaveLength(1);
  });

  it('ignores the second tap of a double tap that lands on the next step', async () => {
    const { store } = renderApp();
    await enterName('Anna');
    await press(AVATAR_NAMES.cat);

    await fireEvent.click(screen.getByRole('button', { name: STYLE_NAMES.tin }));

    expect(store.get().profiles).toHaveLength(0);
  });

  it('goes back one step keeping the name', async () => {
    renderApp();
    expect(screen.queryByRole('button', { name: TEXT.back })).toBeNull();
    await enterName('Anna');
    await press(AVATAR_NAMES.cat);

    await press(TEXT.back);
    await press(TEXT.back);

    expect(screen.getByLabelText<HTMLInputElement>(TEXT.nameLabel).value).toBe('Anna');
  });

  it('warns the adult when data cannot be saved', () => {
    renderApp(null);

    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
  });

  it('tells the adult that a copy of unreadable data was kept', () => {
    localStorage.setItem(DATA_KEY, 'broken');

    renderApp();

    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems.unreadable);
  });

  it('adds a second child and then goes back to the picker, not to the form', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    const { store } = renderApp();

    await press(TEXT.addProfile);
    await enterName('Bruno');
    await press(AVATAR_NAMES.cat);
    await press(STYLE_NAMES.tin);
    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    window.history.back();
    await popped;

    expect(store.get().profiles).toHaveLength(2);
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Bruno' })).toBeDefined());
    expect(screen.queryByLabelText(TEXT.nameLabel)).toBeNull();
  });
});
