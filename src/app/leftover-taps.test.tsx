import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_NAMES, STYLE_NAMES, TEXT } from '../content/text.it';
import { makeProfiles, renderApp, saveData } from '../test/render-app';

let clock = 0;

function tap(name: string) {
  return fireEvent.click(screen.getByRole('button', { name }));
}

function press(name: string) {
  clock += 1000;
  return tap(name);
}

async function enterName(name: string) {
  await fireEvent.input(screen.getByLabelText(TEXT.nameLabel), { target: { value: name } });
  await press(TEXT.next);
}

async function pressExit() {
  const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
  await press(TEXT.leaveBox);
  await popped;
  await vi.waitFor(() => screen.getByRole('heading', { name: TEXT.appName }));
}

async function leaveBox() {
  await pressExit();
  await vi.waitFor(() => expect(document.querySelector('.box-screen')).toBeNull(), { timeout: 3000 });
}

describe('leftover taps', () => {
  beforeEach(() => {
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('reacts at once on the lid when it is the first view of the app', async () => {
    renderApp();

    await tap(TEXT.addProfile);

    expect(screen.getByLabelText(TEXT.nameLabel)).toBeDefined();
  });

  it('does not leave the box with a second tap right after choosing it', async () => {
    renderApp();
    await press(TEXT.addProfile);
    await enterName('Anna');
    await press(AVATAR_NAMES.cat);
    await press(STYLE_NAMES.tin);
    const back = vi.spyOn(window.history, 'back');

    clock += 399;
    await tap(TEXT.leaveBox);
    expect(back).not.toHaveBeenCalled();

    clock += 1;
    await tap(TEXT.leaveBox);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('does not leave the box with a second tap right after touching a face', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    await tap('Anna');
    const back = vi.spyOn(window.history, 'back');

    await tap(TEXT.leaveBox);
    expect(back).not.toHaveBeenCalled();

    clock += 400;
    await tap(TEXT.leaveBox);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('does not leave for the Lab with a second tap right after leaving the box', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    await press('Anna');
    await leaveBox();
    const isFollowed = vi.fn((event: Event) => {
      const followed = !event.defaultPrevented;
      event.preventDefault();
      return followed;
    });
    window.addEventListener('click', isFollowed);

    await fireEvent.click(screen.getByRole('link', { name: TEXT.backToLab }));
    clock += 400;
    await fireEvent.click(screen.getByRole('link', { name: TEXT.backToLab }));
    window.removeEventListener('click', isFollowed);

    expect(isFollowed.mock.results.map(({ value }) => value as boolean)).toEqual([false, true]);
  });

  it('does not open a box with a second tap right after the avatar', async () => {
    saveData({ profiles: makeProfiles('Anna', 'Bruno') });
    renderApp();
    await press('Anna');
    await leaveBox();

    await tap('Bruno');
    expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull();

    clock += 400;
    await tap('Bruno');
    expect(screen.getByRole('heading', { name: TEXT.boxOf('Bruno') })).toBeDefined();
  });

  it('neither starts a game nor opens another box with a second tap while the lid moves', async () => {
    saveData({ profiles: makeProfiles('Anna', 'Bruno') });
    const { container } = renderApp();
    await press('Anna');

    await tap(TEXT.memoryName);
    expect(window.history.state.screen.name).toBe('box');
    expect(container.querySelector('.lid-screen')?.hasAttribute('inert')).toBe(true);
    await vi.waitFor(() => expect(container.querySelector('.lid-screen')).toBeNull(), { timeout: 3000 });

    await pressExit();
    await tap('Bruno');
    expect(screen.queryByRole('heading', { name: TEXT.boxOf('Bruno') })).toBeNull();
    expect(container.querySelector('.box-screen')?.hasAttribute('inert')).toBe(true);
  });

  it('ignores a second tap on both screens after Back or Forward cut the motion of the lid', async () => {
    saveData({ profiles: makeProfiles('Anna', 'Bruno') });
    const { container } = renderApp();
    await press('Anna');

    await pressExit();
    expect(container.querySelector('.box-screen')).toBeNull();
    await tap('Bruno');
    expect(window.history.state.screen.name).toBe('picker');

    await press('Anna');
    await vi.waitFor(() => expect(container.querySelector('.lid-screen')).toBeNull(), { timeout: 3000 });
    await pressExit();
    window.history.forward();
    await vi.waitFor(() => expect(container.querySelector('.lid-screen')).toBeNull());
    await tap(TEXT.memoryName);
    expect(window.history.state.screen.name).toBe('box');

    await press(TEXT.memoryName);
    expect(window.history.state.screen.name).toBe('setup');
  });

  it('does not open the new child form with a second tap right after the avatar', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    await press('Anna');
    await leaveBox();

    await tap(TEXT.addProfile);
    expect(screen.queryByLabelText(TEXT.nameLabel)).toBeNull();

    clock += 400;
    await tap(TEXT.addProfile);
    expect(screen.getByLabelText(TEXT.nameLabel)).toBeDefined();
  });

  it('shows no name error with a second tap right after the plus button', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    await tap(TEXT.addProfile);

    await tap(TEXT.next);
    expect(screen.queryByRole('alert')).toBeNull();

    clock += 400;
    await tap(TEXT.next);
    expect(screen.getByRole('alert').textContent).toBe(TEXT.emptyName);
  });

  it('goes back one step only with a double tap on the back button of the first run', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    await tap(TEXT.addProfile);
    await enterName('Bruno');
    await press(AVATAR_NAMES.cat);
    const back = vi.spyOn(window.history, 'back');

    await press(TEXT.back);
    await tap(TEXT.back);
    expect(screen.getByRole('heading', { name: TEXT.chooseAvatar })).toBeDefined();

    await press(TEXT.back);
    await tap(TEXT.back);
    expect(screen.getByRole('heading', { name: TEXT.nameQuestion })).toBeDefined();
    expect(back).not.toHaveBeenCalled();

    clock += 400;
    await tap(TEXT.back);
    expect(back).toHaveBeenCalledTimes(1);
  });
});
