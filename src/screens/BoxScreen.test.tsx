import { fireEvent, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../content/text.it';
import { GAME_IDS } from '../data/model';
import { stubMedia } from '../test/media';
import { makeProfiles, renderApp, renderWithStore, saveData } from '../test/render-app';
import { PORTRAIT_QUERY } from '../ui/media';
import { BoxScreen } from './BoxScreen';

const [profile] = makeProfiles('Anna');

function renderBox(changes: Partial<typeof profile> = {}, onPlay = vi.fn()) {
  return renderWithStore(
    <BoxScreen profile={{ ...profile, ...changes }} games={GAME_IDS} onLeave={vi.fn()} onPlay={onPlay} />,
  );
}

function takeClock() {
  let time = performance.now();
  vi.spyOn(performance, 'now').mockImplementation(() => time);
  return () => {
    time += 1000;
  };
}

describe('BoxScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('holds only the games inside the box', () => {
    const { container } = renderBox();
    const inside = within(container.querySelector<HTMLElement>('.box-inside')!);

    expect(inside.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      TEXT.snakesName,
      TEXT.memoryName,
    ]);
  });

  it('names the screen after the child', () => {
    renderBox();

    expect(screen.getByRole('heading', { level: 1, name: TEXT.boxOf('Anna') })).toBeDefined();
  });

  it('applies the box style to the whole screen, with frame and background on the box', () => {
    const { container } = renderBox({ frame: 'rope', background: 'night' });

    expect(container.querySelector('main')?.dataset.boxStyle).toBe('cardboard');
    expect(container.querySelector<HTMLElement>('.box')?.dataset).toMatchObject({
      boxStyle: 'cardboard',
      frame: 'rope',
      background: 'night',
    });
    expect(container.querySelector<HTMLElement>('.profile-favourites')?.dataset.background).toBe('night');
  });

  it('keeps the profile always open beside the box in landscape', () => {
    renderBox();

    expect(screen.getByRole('button', { name: TEXT.leaveBox })).toBeDefined();
    expect(screen.queryByRole('button', { name: TEXT.myProfile })).toBeNull();
    expect(screen.queryByRole('button', { name: TEXT.closeProfile })).toBeNull();
  });

  it('opens the profile from its tab in portrait and gives the focus back', async () => {
    stubMedia(PORTRAIT_QUERY);
    renderBox();
    const tab = screen.getByRole('button', { name: TEXT.myProfile });
    expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull();
    takeClock()();
    await fireEvent.click(tab);
    const panel = screen.getByRole('complementary', { name: TEXT.myProfile });

    expect(panel.contains(document.activeElement)).toBe(true);
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: TEXT.myProfile }));
  });

  it.each([
    ['its button', () => screen.getByRole('button', { name: TEXT.closeProfile })],
    ['a tap outside', () => document.querySelector('.profile-shade')!],
  ])('closes the panel with %s, with the rest inert while it is open', async (_way, closer) => {
    stubMedia(PORTRAIT_QUERY);
    const { container } = renderBox();
    const settle = takeClock();
    settle();
    const tab = screen.getByRole('button', { name: TEXT.myProfile });
    await fireEvent.click(tab);
    const rest = container.querySelector('.box-stage')!;

    expect(rest.hasAttribute('inert')).toBe(true);
    expect(tab.getAttribute('aria-expanded')).toBe('true');
    expect(rest.contains(screen.getByRole('complementary'))).toBe(false);

    settle();
    await fireEvent.click(closer());

    expect(screen.queryByRole('complementary')).toBeNull();
    expect(rest.hasAttribute('inert')).toBe(false);
    expect(tab.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(tab);
  });

  it('turns the open panel into the column when the screen goes to landscape', async () => {
    const media = stubMedia(PORTRAIT_QUERY);
    const { container } = renderBox();
    takeClock()();
    await fireEvent.click(screen.getByRole('button', { name: TEXT.myProfile }));
    screen.getByRole('button', { name: TEXT.closeProfile }).focus();

    media.set(PORTRAIT_QUERY, false);

    const column = screen.getByRole('complementary', { name: TEXT.myProfile });
    expect(column.hasAttribute('data-overlay')).toBe(false);
    expect(column.contains(document.activeElement)).toBe(true);
    expect(container.querySelector('[inert]')).toBeNull();
    expect(container.querySelector('.profile-shade')).toBeNull();
    expect(screen.queryByRole('button', { name: TEXT.myProfile })).toBeNull();
  });

  it('goes back to the lid from the exit of the profile', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    saveData({ profiles: [profile] });
    renderApp();
    await fireEvent.click(screen.getByRole('button', { name: profile.name }));
    now.mockReturnValue(1000);

    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.leaveBox }));
    await popped;

    await vi.waitFor(() => expect(screen.getByRole('button', { name: profile.name })).toBeDefined());
    await vi.waitFor(() => expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull(), { timeout: 3000 });
  });

  it('offers snakes and ladders, but not to a tap left over from the previous screen', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    const onPlay = vi.fn();
    renderBox({}, onPlay);
    const game = screen.getByRole('button', { name: TEXT.snakesName });

    await fireEvent.click(game);
    expect(onPlay).not.toHaveBeenCalled();
    now.mockReturnValue(1000);
    await fireEvent.click(game);

    expect(onPlay).toHaveBeenCalledWith('snakes');
  });

  it('ignores a leftover tap on the tab, and on a game just after the panel closes', async () => {
    stubMedia(PORTRAIT_QUERY);
    const settle = takeClock();
    const onPlay = vi.fn();
    renderBox({}, onPlay);
    const tab = screen.getByRole('button', { name: TEXT.myProfile });

    await fireEvent.click(tab);
    expect(screen.queryByRole('complementary')).toBeNull();

    settle();
    await fireEvent.click(tab);
    settle();
    await fireEvent.click(document.querySelector('.profile-shade')!);
    await fireEvent.click(screen.getByRole('button', { name: TEXT.snakesName }));

    expect(onPlay).not.toHaveBeenCalled();
  });
});
