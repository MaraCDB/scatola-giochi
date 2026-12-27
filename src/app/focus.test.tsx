import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_NAMES, TEXT } from '../content/text.it';
import { makeProfiles, renderApp, saveData } from '../test/render-app';

let clock = 0;

function press(name: string) {
  clock += 1000;
  return fireEvent.click(screen.getByRole('button', { name }));
}

async function goBack() {
  const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
  await press(TEXT.back);
  await popped;
}

function heading(name: string) {
  return screen.getByRole('heading', { name });
}

describe('focus', () => {
  beforeEach(() => {
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('leaves the focus alone on the first load and then follows the steps', async () => {
    renderApp();
    expect(document.activeElement).toBe(document.body);

    await press(TEXT.addProfile);
    expect(document.activeElement).toBe(screen.getByLabelText(TEXT.nameLabel));

    await fireEvent.input(screen.getByLabelText(TEXT.nameLabel), { target: { value: 'Anna' } });
    await press(TEXT.next);
    expect(document.activeElement).toBe(heading(TEXT.chooseAvatar));

    await press(AVATAR_NAMES.cat);
    expect(document.activeElement).toBe(heading(TEXT.chooseStyle));

    await press(TEXT.back);
    await press(TEXT.back);
    expect(document.activeElement).toBe(screen.getByLabelText(TEXT.nameLabel));
  });

  it('follows the screens, with the name field ready when a child is added', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    expect(document.activeElement).toBe(document.body);

    await press(TEXT.addProfile);
    expect(document.activeElement).toBe(screen.getByLabelText(TEXT.nameLabel));

    await goBack();
    await vi.waitFor(() => expect(document.activeElement).toBe(heading(TEXT.appName)));

    await press('Anna');
    expect(document.activeElement).toBe(heading(TEXT.boxOf('Anna')));
  });
});
