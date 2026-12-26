import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ITEM_NAMES, TEXT } from '../content/text.it';
import { makeProfiles, renderApp, renderWithStore, saveData } from '../test/render-app';
import { BoxScreen } from './BoxScreen';

const [profile] = makeProfiles('Anna');

describe('BoxScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows six slots with the die first', () => {
    const { container } = renderWithStore(<BoxScreen profile={profile} onLeave={vi.fn()} onPlay={vi.fn()} />);
    const slots = [...container.querySelectorAll('.slot')];

    expect(slots).toHaveLength(6);
    expect(slots[0].getAttribute('aria-label')).toBe(ITEM_NAMES.die);
    expect(screen.getAllByRole('img', { name: TEXT.emptySlot })).toHaveLength(5);
    expect(container.querySelectorAll('button.slot')).toHaveLength(1);
  });

  it('applies the box style to the whole screen, with frame and background on the box', () => {
    const { container } = renderWithStore(
      <BoxScreen profile={{ ...profile, frame: 'rope', background: 'night' }} onLeave={vi.fn()} onPlay={vi.fn()} />,
    );

    expect(container.querySelector('main')?.dataset.boxStyle).toBe('cardboard');
    expect(container.querySelector<HTMLElement>('.box')?.dataset).toMatchObject({
      boxStyle: 'cardboard',
      frame: 'rope',
      background: 'night',
    });
  });

  it('goes back to the picker from the avatar', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    saveData({ profiles: [profile] });
    renderApp();
    await fireEvent.click(screen.getByRole('button', { name: profile.name }));
    now.mockReturnValue(1000);

    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.leaveBox }));
    await popped;

    await vi.waitFor(() => expect(screen.getByRole('button', { name: profile.name })).toBeDefined());
    expect(screen.queryByRole('button', { name: TEXT.leaveBox })).toBeNull();
  });

  it('leaves only once on a double tap of the avatar', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    const onLeave = vi.fn();
    renderWithStore(<BoxScreen profile={profile} onLeave={onLeave} onPlay={vi.fn()} />);
    now.mockReturnValue(1000);
    const avatar = screen.getByRole('button', { name: TEXT.leaveBox });

    avatar.click();
    avatar.click();

    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  it('offers snakes and ladders, but not to a tap left over from the previous screen', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    const onPlay = vi.fn();
    renderWithStore(<BoxScreen profile={profile} onLeave={vi.fn()} onPlay={onPlay} />);
    const game = screen.getByRole('button', { name: TEXT.snakesName });

    await fireEvent.click(game);
    expect(onPlay).not.toHaveBeenCalled();
    now.mockReturnValue(1000);
    await fireEvent.click(game);

    expect(onPlay).toHaveBeenCalledWith('snakes');
  });

  it('plays the animation of a touched item again at every touch', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    renderWithStore(<BoxScreen profile={profile} onLeave={vi.fn()} onPlay={vi.fn()} />);
    now.mockReturnValue(1000);
    const die = screen.getByRole('button', { name: ITEM_NAMES.die });
    const artwork = () => die.querySelector('.artwork');
    const before = artwork();

    await fireEvent.click(die);
    const first = artwork();
    await fireEvent.click(die);

    expect(die.hasAttribute('data-playing')).toBe(true);
    expect(first).not.toBe(before);
    expect(artwork()).not.toBe(first);
  });

  it('ignores the second tap of a double tap made on the previous screen', async () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    renderWithStore(<BoxScreen profile={profile} onLeave={vi.fn()} onPlay={vi.fn()} />);
    const die = screen.getByRole('button', { name: ITEM_NAMES.die });

    now.mockReturnValue(120);
    await fireEvent.click(die);

    expect(die.hasAttribute('data-playing')).toBe(false);
  });
});
