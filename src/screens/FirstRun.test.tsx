import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_NAMES, STYLE_NAMES, TEXT } from '../content/text.it';
import { MAX_NAME_LENGTH } from '../data/model';
import { DATA_KEY } from '../data/storage';
import { makeFullStorage, makeProfiles, renderApp, saveData } from '../test/render-app';

let clock = 0;

function press(name: string) {
  clock += 1000;
  return fireEvent.click(screen.getByRole('button', { name }));
}

async function enterName(name: string) {
  await fireEvent.input(screen.getByLabelText(TEXT.nameLabel), { target: { value: name } });
  await press(TEXT.next);
}

function mockFullscreen() {
  const requestFullscreen = vi.fn(() => Promise.resolve());
  Object.assign(document.documentElement, { requestFullscreen });
  return requestFullscreen;
}

async function createChild(name: string) {
  await enterName(name);
  await press(AVATAR_NAMES.cat);
  await press(STYLE_NAMES.tin);
}

describe('FirstRun', () => {
  beforeEach(() => {
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    Reflect.deleteProperty(document.documentElement, 'requestFullscreen');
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

  it('focuses the empty name field and describes it with the message', async () => {
    renderApp();
    const input = screen.getByLabelText(TEXT.nameLabel);
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(input.hasAttribute('aria-describedby')).toBe(false);

    await press(TEXT.next);

    expect(document.activeElement).toBe(input);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);

    await fireEvent.input(input, { target: { value: 'Anna' } });

    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(input.hasAttribute('aria-describedby')).toBe(false);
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

  it('opens the first box in fullscreen, one history entry after the picker', async () => {
    const requestFullscreen = mockFullscreen();
    window.history.pushState(null, '');
    renderApp();
    const pickerDepth = window.history.length;

    await createChild('Anna');

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Anna' })).toBeDefined();
    expect(window.history.length).toBe(pickerDepth + 1);
  });

  it('replaces the form with the box of an added child, in fullscreen', async () => {
    const requestFullscreen = mockFullscreen();
    saveData({ profiles: makeProfiles('Anna') });
    window.history.pushState(null, '');
    renderApp();
    const pickerDepth = window.history.length;

    await press(TEXT.addProfile);
    await createChild('Bruno');

    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Bruno' })).toBeDefined();
    expect(window.history.length).toBe(pickerDepth + 1);
  });

  it('stays on the picker with the warning when the first child cannot be saved', async () => {
    const requestFullscreen = mockFullscreen();
    renderApp(makeFullStorage());

    await createChild('Anna');

    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
    expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull();
    expect(window.history.state).toMatchObject({ screen: { name: 'picker' } });
    expect(requestFullscreen).not.toHaveBeenCalled();

    await press('Anna');

    expect(screen.getByRole('heading', { name: 'Anna' })).toBeDefined();
  });

  it('goes back to the picker with the warning when an added child cannot be saved', async () => {
    const requestFullscreen = mockFullscreen();
    saveData({ profiles: makeProfiles('Anna') });
    renderApp(makeFullStorage());
    await press(TEXT.addProfile);
    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));

    await createChild('Bruno');
    await popped;

    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Bruno' })).toBeDefined());
    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
    expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull();
    expect(window.history.state).toMatchObject({ screen: { name: 'picker' } });
    expect(requestFullscreen).not.toHaveBeenCalled();
  });
});
