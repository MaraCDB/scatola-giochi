import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ITEM_NAMES, TEXT } from '../content/text.it';
import { makeProfiles } from '../test/render-app';
import { Icon } from '../ui/Icon';
import { ProfilePanel } from './ProfilePanel';

const [profile] = makeProfiles('Anna');
const isSettled = () => false;

function renderPanel(props: Partial<Parameters<typeof ProfilePanel>[0]> = {}) {
  return render(
    <ProfilePanel
      profile={profile}
      isLeftoverTap={isSettled}
      onExit={vi.fn()}
      onClose={vi.fn()}
      onOpenBackpack={vi.fn()}
      onOpenDrawer={vi.fn()}
      {...props}
    />,
  );
}

describe('ProfilePanel', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the child with the level and six slots, the die first', () => {
    const { container } = renderPanel();
    const slots = [...container.querySelectorAll('.slot')];

    expect(screen.getByText('Anna')).toBeDefined();
    expect(container.querySelector('.avatar > .artwork')).not.toBeNull();
    expect(container.querySelector('.level-header')).not.toBeNull();
    expect(screen.getByRole('heading', { name: TEXT.myFavourites })).toBeDefined();
    expect(slots).toHaveLength(6);
    expect(slots[0].getAttribute('aria-label')).toBe(ITEM_NAMES.die);
    expect(screen.getAllByRole('button', { name: TEXT.emptySlotOpensBackpack })).toHaveLength(5);
    expect(container.querySelectorAll('button.slot')).toHaveLength(6);
  });

  it('plays the animation of a touched item again at every touch', async () => {
    renderPanel();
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

  it('ignores taps left over from the previous screen on the items', async () => {
    renderPanel({ isLeftoverTap: () => true });
    const die = screen.getByRole('button', { name: ITEM_NAMES.die });

    await fireEvent.click(die);

    expect(die.hasAttribute('data-playing')).toBe(false);
  });

  it('opens the backpack from its button and from an empty slot, but not with a leftover tap', async () => {
    let isLeftover = true;
    const onOpenBackpack = vi.fn();
    renderPanel({ isLeftoverTap: () => isLeftover, onOpenBackpack });
    const openers = [
      screen.getByRole('button', { name: TEXT.myBackpack }),
      screen.getAllByRole('button', { name: TEXT.emptySlotOpensBackpack })[0],
    ];

    for (const opener of openers) await fireEvent.click(opener);
    expect(onOpenBackpack).not.toHaveBeenCalled();

    isLeftover = false;
    for (const opener of openers) await fireEvent.click(opener);
    expect(onOpenBackpack).toHaveBeenCalledTimes(2);
  });

  it('keeps the empty places on the backpack', async () => {
    const onOpenBackpack = vi.fn();
    const onOpenDrawer = vi.fn();
    renderPanel({ onOpenBackpack, onOpenDrawer });

    for (const place of screen.getAllByRole('button', { name: TEXT.emptySlotOpensBackpack })) await fireEvent.click(place);

    expect(onOpenBackpack).toHaveBeenCalledTimes(5);
    expect(onOpenDrawer).not.toHaveBeenCalled();
  });

  it('opens the drawer from its button, but not with a leftover tap', async () => {
    let isLeftover = true;
    const onOpenDrawer = vi.fn();
    renderPanel({ isLeftoverTap: () => isLeftover, onOpenDrawer });
    const drawer = screen.getByRole('button', { name: TEXT.myDrawer });

    await fireEvent.click(drawer);
    expect(onOpenDrawer).not.toHaveBeenCalled();

    isLeftover = false;
    await fireEvent.click(drawer);
    expect(onOpenDrawer).toHaveBeenCalledTimes(1);
  });

  it('puts the backpack and the drawer before the favourites, so that short screens show them at once', () => {
    renderPanel();
    const labels = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'));
    const backpack = labels.indexOf(TEXT.myBackpack);

    expect(labels.slice(backpack, backpack + 3)).toEqual([TEXT.myBackpack, TEXT.myDrawer, ITEM_NAMES.die]);
  });

  it('shows the open door on the way out', () => {
    const door = render(<Icon name="door" />).container.innerHTML;
    renderPanel();

    expect(screen.getByRole('button', { name: TEXT.leaveBox }).querySelector('.icon')!.outerHTML).toBe(door);
  });

  it('takes the focus, and reports the way out and the closing', async () => {
    const onExit = vi.fn();
    const onClose = vi.fn();
    renderPanel({ onExit, onClose });

    expect(document.activeElement).toBe(screen.getByRole('complementary', { name: TEXT.myProfile }));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.leaveBox }));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.closeProfile }));

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
