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

async function leaveBox() {
  const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
  await press(TEXT.leaveBox);
  await popped;
  await vi.waitFor(() => screen.getByRole('heading', { name: TEXT.appName }));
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
