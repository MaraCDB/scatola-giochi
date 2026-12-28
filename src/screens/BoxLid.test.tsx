import { act, fireEvent, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../content/text.it';
import { createTapper, makeFullStorage, makeProfiles, renderApp, saveData } from '../test/render-app';

describe('BoxLid', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows the title, the children and the plus button', () => {
    saveData({ profiles: makeProfiles('Anna') });

    renderApp();

    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Anna' })).toBeDefined();
    expect(screen.getByRole('button', { name: TEXT.addProfile })).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows only the logo with the name of the game and the dragon on the cover', () => {
    const { container } = renderApp();
    const cover = container.querySelector<HTMLElement>('.lid-cover')!;

    expect(within(cover).getByRole('heading').contains(within(cover).getByRole('img', { name: TEXT.appName }))).toBe(true);
    expect(cover.querySelectorAll('img')).toHaveLength(2);
    expect(cover.querySelector('.lid-dragon img')).not.toBeNull();
  });

  it('shows only the plus on the very first start, which leads to the name form', async () => {
    renderApp();
    const lid = screen.getByRole('main');

    expect(within(lid).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      TEXT.muteSound,
      TEXT.addProfile,
    ]);

    await createTapper()(TEXT.addProfile);

    expect(screen.getByLabelText(TEXT.nameLabel)).toBeDefined();
  });

  it('links back to the page of the Lab from the lid only', async () => {
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();
    const link = () => screen.queryByRole('link', { name: TEXT.backToLab });

    expect(link()?.getAttribute('href')).toBe('https://lab.maramelchiori.it/');
    expect(link()?.hasAttribute('target')).toBe(false);

    await fireEvent.click(screen.getByRole('button', { name: 'Anna' }));
    await vi.waitFor(() => expect(link()).toBeNull(), { timeout: 3000 });
  });

  it('hides the plus button with six children', () => {
    saveData({ profiles: makeProfiles('A', 'B', 'C', 'D', 'E', 'F') });

    renderApp();

    expect(screen.getByRole('list').querySelectorAll('button')).toHaveLength(6);
    expect(screen.queryByRole('button', { name: TEXT.addProfile })).toBeNull();
  });

  it('opens the box of the touched face', async () => {
    saveData({ profiles: makeProfiles('Anna', 'Bruno') });
    renderApp();

    await fireEvent.click(screen.getByRole('button', { name: 'Bruno' }));

    expect(screen.getByRole('heading', { name: TEXT.boxOf('Bruno') })).toBeDefined();
  });

  it('wears the box style of the last child who played', () => {
    const [anna, bruno] = makeProfiles('Anna', 'Bruno');
    saveData({ profiles: [anna, { ...bruno, boxStyle: 'print' }], lastProfileId: bruno.id });

    const { container } = renderApp();

    expect(container.querySelector<HTMLElement>('.child-view')?.dataset.boxStyle).toBe('print');
  });

  it('remembers who opened a box', async () => {
    const [anna, bruno] = makeProfiles('Anna', 'Bruno');
    saveData({ profiles: [anna, bruno] });
    const { store } = renderApp();

    await createTapper()('Bruno');

    expect(store.get().lastProfileId).toBe(bruno.id);
  });

  it('comes back when the profile no longer exists', async () => {
    const profiles = makeProfiles('Anna', 'Bruno');
    saveData({ profiles });
    const { store } = renderApp();
    await fireEvent.click(screen.getByRole('button', { name: 'Bruno' }));

    await act(() => store.update((data) => ({ ...data, profiles: [profiles[0]] })));

    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Anna' })).toBeDefined();
  });

  it('warns the adult on the lid too', () => {
    saveData({ profiles: makeProfiles('Anna') });
    const { store } = renderApp(makeFullStorage());

    void act(() => store.update((data) => ({ ...data, settings: { ...data.settings, muted: true } })));

    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
  });
});
