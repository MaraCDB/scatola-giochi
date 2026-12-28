import { fireEvent, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEXT } from '../content/text.it';
import { GAME_IDS } from '../data/model';
import { stubMedia } from '../test/media';
import { makeProfiles, renderApp, renderWithStore, saveData } from '../test/render-app';
import { PORTRAIT_QUERY } from '../ui/media';
import { BoxScreen } from './BoxScreen';

const [profile] = makeProfiles('Anna');

const ORIENTATIONS = [
  ['portrait', [PORTRAIT_QUERY]],
  ['landscape', []],
] as const;

function renderBox(changes: Partial<typeof profile> = {}, onPlay = vi.fn(), onLeave = vi.fn()) {
  return renderWithStore(
    <BoxScreen profile={{ ...profile, ...changes }} games={GAME_IDS} onLeave={onLeave} onPlay={onPlay} />,
  );
}

const profileButton = () => screen.getByRole('button', { name: TEXT.myProfile });
const panelExit = () => within(screen.getByRole('complementary')).getByRole('button', { name: TEXT.leaveBox });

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
      TEXT.gooseName,
      TEXT.memoryName,
    ]);
  });

  it('names the screen after the child', () => {
    renderBox();

    expect(screen.getByRole('heading', { level: 1, name: TEXT.boxOf('Anna') })).toBeDefined();
  });

  it('applies the box style to the whole screen, with frame and background on the box', async () => {
    const { container } = renderBox({ frame: 'rope', background: 'night' });
    takeClock()();
    await fireEvent.click(profileButton());

    expect(container.querySelector('main')?.dataset.boxStyle).toBe('cardboard');
    expect(container.querySelector<HTMLElement>('.box')?.dataset).toMatchObject({
      boxStyle: 'cardboard',
      frame: 'rope',
      background: 'night',
    });
    expect(container.querySelector<HTMLElement>('.profile-favourites')?.dataset.background).toBe('night');
  });

  it('keeps the profile closed in landscape, behind a column of three buttons', () => {
    const { container } = renderBox({ stars: 4 });
    const column = [...container.querySelectorAll('.box-stage > button')];

    expect(column.map((button) => button.getAttribute('aria-label'))).toEqual([
      TEXT.myProfile,
      TEXT.leaveBox,
      TEXT.muteSound,
    ]);
    expect(profileButton().getAttribute('aria-expanded')).toBe('false');
    expect(profileButton().querySelector('.level-badge')?.textContent).toBe('2');
    expect(profileButton().querySelector('.icon')).not.toBeNull();
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('shows only the face on the tab in portrait, with no way out beside it', () => {
    stubMedia(PORTRAIT_QUERY);
    renderBox();

    expect(profileButton().querySelector('.level-badge, .icon')).toBeNull();
    expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull();
  });

  it.each(ORIENTATIONS)('opens the profile in %s and gives the focus back after Escape', async (_name, queries) => {
    stubMedia(...queries);
    renderBox();
    takeClock()();
    await fireEvent.click(profileButton());
    const panel = screen.getByRole('complementary', { name: TEXT.myProfile });

    expect(panel.contains(document.activeElement)).toBe(true);
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(document.activeElement).toBe(profileButton());
  });

  describe.each(ORIENTATIONS)('the open panel in %s', (_name, queries) => {
    it.each([
      ['its button', () => screen.getByRole('button', { name: TEXT.closeProfile })],
      ['a tap outside', () => document.querySelector('.profile-shade')!],
    ])('closes with %s, with the rest inert while it is open', async (_way, closer) => {
      stubMedia(...queries);
      const { container } = renderBox();
      const settle = takeClock();
      settle();
      const button = profileButton();
      await fireEvent.click(button);
      const rest = container.querySelector('.box-stage')!;

      expect(rest.hasAttribute('inert')).toBe(true);
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(rest.contains(screen.getByRole('complementary'))).toBe(false);

      settle();
      await fireEvent.click(closer());

      expect(screen.queryByRole('complementary')).toBeNull();
      expect(rest.hasAttribute('inert')).toBe(false);
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(button);
    });
  });

  it.each([
    ['upright to sideways', true],
    ['sideways to upright', false],
  ])('keeps the panel open, with its focus, when the screen turns from %s', async (_way, isPortraitFirst) => {
    const media = stubMedia(...(isPortraitFirst ? [PORTRAIT_QUERY] : []));
    renderBox();
    takeClock()();
    const button = profileButton();
    await fireEvent.click(button);
    const panel = screen.getByRole('complementary', { name: TEXT.myProfile });
    screen.getByRole('button', { name: TEXT.closeProfile }).focus();

    media.set(PORTRAIT_QUERY, !isPortraitFirst);

    expect(screen.getByRole('complementary', { name: TEXT.myProfile })).toBe(panel);
    expect(panel.contains(document.activeElement)).toBe(true);
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(button);
  });

  it('leaves from the column only once on a double tap', () => {
    const onLeave = vi.fn();
    renderBox({}, vi.fn(), onLeave);
    takeClock()();
    const exit = screen.getByRole('button', { name: TEXT.leaveBox });

    exit.click();
    exit.click();

    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it('leaves only once, whichever exit is tapped', async () => {
    const onLeave = vi.fn();
    const { container } = renderBox({}, vi.fn(), onLeave);
    const settle = takeClock();
    settle();
    await fireEvent.click(profileButton());
    settle();

    await fireEvent.click(panelExit());
    await fireEvent.click(container.querySelector('.box-leave')!);

    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it('ignores leftover taps on the column and on the exit of the panel', async () => {
    const onLeave = vi.fn();
    const settle = takeClock();
    renderBox({}, vi.fn(), onLeave);

    await fireEvent.click(profileButton());
    await fireEvent.click(screen.getByRole('button', { name: TEXT.leaveBox }));
    expect(screen.queryByRole('complementary')).toBeNull();

    settle();
    await fireEvent.click(profileButton());
    await fireEvent.click(panelExit());

    expect(onLeave).not.toHaveBeenCalled();
  });

  it('goes back to the lid from the exit of the column', async () => {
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
