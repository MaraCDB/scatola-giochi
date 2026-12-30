import { fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHEETS } from '../../content/sheets';
import { TEXT } from '../../content/text.it';
import { SHEET_IDS } from '../../data/model';
import { createTapper, makeProfiles, renderWithStore } from '../../test/render-app';
import { DrawerScreen } from './DrawerScreen';

const [anna] = makeProfiles('Anna');
const STARS_FOR_LEVEL_4 = 12;

function openDrawer() {
  const tap = createTapper();
  const onOpen = vi.fn();
  const onBack = vi.fn();
  const view = renderWithStore(
    <DrawerScreen profile={{ ...anna, stars: STARS_FOR_LEVEL_4 }} onOpen={onOpen} onBack={onBack} />,
  );
  return { ...view, tap, onOpen, onBack };
}

const sheet = (name: string) => screen.getByRole('button', { name });

describe('DrawerScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens a won sheet', async () => {
    const { tap, onOpen, onBack } = openDrawer();

    await tap(SHEETS['recipe-1'].title);

    expect(onOpen).toHaveBeenCalledExactlyOnceWith('recipe-1');
    expect(onBack).not.toHaveBeenCalled();
  });

  it('opens one sheet on a double tap', async () => {
    const { tap, onOpen, onBack } = openDrawer();

    await fireEvent.click(sheet(SHEETS['coloring-1'].title));
    expect(onOpen).not.toHaveBeenCalled();

    await tap(SHEETS['coloring-1'].title);
    await tap(SHEETS['coloring-1'].title);
    await tap(TEXT.back);

    expect(onOpen).toHaveBeenCalledExactlyOnceWith('coloring-1');
    expect(onBack).not.toHaveBeenCalled();
  });

  it('keeps a closed sheet shut and shows its level', async () => {
    const { tap, onOpen, container } = openDrawer();
    const closedName = TEXT.lockedPrize(SHEETS['together-2'].title, 12);

    await tap(closedName);

    expect(onOpen).not.toHaveBeenCalled();
    expect(sheet(closedName).getAttribute('aria-disabled')).toBe('true');
    expect(sheet(closedName).querySelector('.level-badge')!.textContent).toBe('12');
    expect(container.querySelectorAll('.pages > .prize')).toHaveLength(SHEET_IDS.length);
    expect(container.querySelectorAll('.pages > .prize:not([aria-disabled])')).toHaveLength(2);
  });

  it('shows no words', () => {
    const { container } = openDrawer();

    expect(container.textContent).not.toMatch(/\p{L}/u);
    for (const button of screen.getAllByRole('button')) expect(button.getAttribute('aria-label')).toBeTruthy();
  });
});
