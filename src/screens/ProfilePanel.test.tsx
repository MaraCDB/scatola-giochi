import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ITEM_NAMES, TEXT } from '../content/text.it';
import { makeProfiles } from '../test/render-app';
import { ProfilePanel } from './ProfilePanel';

const [profile] = makeProfiles('Anna');
const isSettled = () => false;

describe('ProfilePanel', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the child with the level and six slots, the die first', () => {
    const { container } = render(<ProfilePanel profile={profile} isLeftoverTap={isSettled} onExit={vi.fn()} />);
    const slots = [...container.querySelectorAll('.slot')];

    expect(screen.getByText('Anna')).toBeDefined();
    expect(container.querySelector('.avatar > .artwork')).not.toBeNull();
    expect(container.querySelector('.level-header')).not.toBeNull();
    expect(screen.getByRole('heading', { name: TEXT.myFavourites })).toBeDefined();
    expect(slots).toHaveLength(6);
    expect(slots[0].getAttribute('aria-label')).toBe(ITEM_NAMES.die);
    expect(screen.getAllByRole('img', { name: TEXT.emptySlot })).toHaveLength(5);
    expect(container.querySelectorAll('button.slot')).toHaveLength(1);
  });

  it('plays the animation of a touched item again at every touch', async () => {
    render(<ProfilePanel profile={profile} isLeftoverTap={isSettled} onExit={vi.fn()} />);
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

  it('ignores taps left over from the previous screen', async () => {
    const onExit = vi.fn();
    render(<ProfilePanel profile={profile} isLeftoverTap={() => true} onExit={onExit} />);
    const die = screen.getByRole('button', { name: ITEM_NAMES.die });

    await fireEvent.click(die);
    await fireEvent.click(screen.getByRole('button', { name: TEXT.leaveBox }));

    expect(die.hasAttribute('data-playing')).toBe(false);
    expect(onExit).not.toHaveBeenCalled();
  });

  it('leaves only once on a double tap', () => {
    const onExit = vi.fn();
    render(<ProfilePanel profile={profile} isLeftoverTap={isSettled} onExit={onExit} />);
    const exit = screen.getByRole('button', { name: TEXT.leaveBox });

    exit.click();
    exit.click();

    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('takes the focus and can be closed only when it is a panel', async () => {
    const onClose = vi.fn();
    render(<ProfilePanel profile={profile} isLeftoverTap={isSettled} onExit={vi.fn()} onClose={onClose} />);

    expect(document.activeElement).toBe(screen.getByRole('complementary', { name: TEXT.myProfile }));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.closeProfile }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
