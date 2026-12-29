import { act, fireEvent, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LID_MOTION_MS } from '../../app/use-lid-motion';
import {
  AVATAR_NAMES,
  BACKGROUND_NAMES,
  FRAME_NAMES,
  ITEM_NAMES,
  pawnName,
  STYLE_NAMES,
  TEXT,
} from '../../content/text.it';
import { BOX_STYLES, ITEM_IDS, PAWN_IDS, type AppData, type Profile } from '../../data/model';
import { DATA_KEY } from '../../data/storage';
import { createSnakes } from '../../games/snakes/rules';
import { celebrated, createTapper, makeFullStorage, makeProfiles, renderApp, saveData } from '../../test/render-app';

const [anna] = makeProfiles('Anna');
const STARS_FOR_LEVEL = { 2: 2, 3: 6, 6: 30, 13: 100 } as const;

const savedProfile = (): Profile => (JSON.parse(localStorage.getItem(DATA_KEY) as string) as AppData).profiles[0];

async function openBox(changes: Partial<Profile> = {}, storage: Storage = localStorage) {
  const tap = createTapper();
  saveData({ profiles: [celebrated({ ...anna, ...changes })] });
  const view = renderApp(storage);
  await tap('Anna');
  return { ...view, tap };
}

async function openBackpack(changes: Partial<Profile> = {}, storage: Storage = localStorage) {
  const view = await openBox(changes, storage);
  await view.tap(TEXT.myProfile);
  await view.tap(TEXT.myBackpack);
  return view;
}

const title = () => screen.getByRole('heading', { level: 1, name: TEXT.myBackpack });
const prize = (name: string) => screen.getByRole('button', { name });
const backpack = () => document.querySelector<HTMLElement>('main.backpack')!;
const places = () => [...document.querySelectorAll('.backpack-slots > .slot')];
const shelfItem = (name: string) =>
  within(document.querySelector<HTMLElement>('.backpack-prizes')!).getByRole('button', { name });
const status = () => backpack().querySelector('.backpack-mine > [role="status"]')!.textContent;
const fullSlots = ['die', 'cat', 'yarn', 'cow', 'dragon', 'rocket'] as const;

function stubPointerOver(index: number) {
  HTMLElement.prototype.setPointerCapture = vi.fn();
  document.elementFromPoint = () => places()[index];
}

async function slide(place: Element) {
  await fireEvent.pointerDown(place, { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
  await fireEvent.pointerMove(place, { pointerId: 1, clientX: 20, clientY: 0 });
}

const release = (place: Element) => fireEvent.pointerUp(place, { pointerId: 1, clientX: 20, clientY: 0 });

describe('BackpackScreen', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
    Reflect.deleteProperty(HTMLElement.prototype, 'setPointerCapture');
    Reflect.deleteProperty(document, 'elementFromPoint');
  });

  it('opens from the profile and goes back to the open box without the lid motion', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const advance = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    const { tap, container } = await openBox();
    const lidMotion = () => container.querySelector('[data-lid-motion]');
    await advance(LID_MOTION_MS);
    await tap(TEXT.myProfile);
    await tap(TEXT.myBackpack);

    expect(document.activeElement).toBe(title());
    expect(prize(TEXT.prizeTabs.item).getAttribute('aria-pressed')).toBe('true');
    expect(lidMotion()).toBeNull();

    const popped = new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
    await tap(TEXT.back);
    await advance(5);
    await popped;

    expect(screen.getByRole('heading', { level: 1, name: TEXT.boxOf('Anna') })).toBeDefined();
    expect(screen.queryByRole('complementary', { name: TEXT.myProfile })).toBeNull();
    expect(lidMotion()).toBeNull();
    expect(container.querySelector('.box-lid')).toBeNull();
  });

  it('opens from an empty slot', async () => {
    const { tap } = await openBox();
    await tap(TEXT.myProfile);
    await tap(screen.getAllByRole('button', { name: TEXT.emptySlotOpensBackpack })[0]);

    expect(title()).toBeDefined();
    expect(places().map((place) => place.getAttribute('aria-label'))).toEqual([
      ITEM_NAMES.die,
      ...Array<string>(5).fill(TEXT.emptySlot),
    ]);
  });

  it('uses a won prize at once', async () => {
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[13] });
    const choices = [
      { tab: TEXT.prizeTabs.box, name: STYLE_NAMES.tin, expected: { boxStyle: 'tin', secondStyle: 'tin' } },
      { tab: TEXT.prizeTabs.frame, name: FRAME_NAMES.rope, expected: { frame: 'rope' } },
      { tab: TEXT.prizeTabs.background, name: BACKGROUND_NAMES.night, expected: { background: 'night' } },
      { tab: TEXT.prizeTabs.avatar, name: AVATAR_NAMES.dragon, expected: { avatar: 'dragon' } },
      { tab: TEXT.prizeTabs.pawn, name: pawnName('silver-cat'), expected: { pawn: 'silver-cat' } },
    ];

    for (const { tab, name, expected } of choices) {
      await tap(tab);
      await tap(name);

      expect(prize(name).getAttribute('aria-pressed')).toBe('true');
      expect(savedProfile()).toMatchObject(expected);
    }

    expect(backpack().dataset.boxStyle).toBe('tin');
    expect(backpack().querySelector<HTMLElement>('.box')!.dataset.frame).toBe('rope');
    expect(backpack().querySelector<HTMLElement>('.backpack-slots')!.dataset.background).toBe('night');
  });

  it('does nothing on a locked prize', async () => {
    const { tap } = await openBackpack();
    const before = localStorage.getItem(DATA_KEY);
    const lockedPrizes = [
      [TEXT.prizeTabs.box, TEXT.lockedPrize(STYLE_NAMES.tin, 6)],
      [TEXT.prizeTabs.item, TEXT.lockedPrize(ITEM_NAMES.cat, 2)],
      [TEXT.prizeTabs.frame, TEXT.lockedPrize(FRAME_NAMES.rope, 3)],
      [TEXT.prizeTabs.background, TEXT.lockedPrize(BACKGROUND_NAMES.meadow, 4)],
      [TEXT.prizeTabs.avatar, TEXT.lockedPrize(AVATAR_NAMES.rabbit, 11)],
      [TEXT.prizeTabs.pawn, TEXT.lockedPrize(pawnName('silver-cat'), 13)],
    ];

    for (const [tab, name] of lockedPrizes) {
      await tap(tab);
      expect(prize(name).getAttribute('aria-disabled')).toBe('true');
      await tap(name);
    }

    expect(localStorage.getItem(DATA_KEY)).toBe(before);
  });

  it('says at which level a prize is won', async () => {
    const { tap } = await openBackpack();
    const shelf = () => [...document.querySelectorAll<HTMLElement>('.backpack-prizes > .prize')];
    const level = (name: string) => prize(name).querySelector('.level-badge')!.textContent;

    expect(shelf()).toHaveLength(ITEM_IDS.length);
    expect(level(TEXT.lockedPrize(ITEM_NAMES.rainbow, 12))).toBe('12');
    expect(shelfItem(ITEM_NAMES.die).querySelector('.level-badge')).toBeNull();

    await tap(TEXT.prizeTabs.avatar);
    expect(level(TEXT.lockedPrize(AVATAR_NAMES.rabbit, 11))).toBe('11');

    await tap(TEXT.prizeTabs.pawn);
    expect(shelf()).toHaveLength(PAWN_IDS.length);
    expect(level(TEXT.lockedPrize(pawnName('silver-dragon'), 20))).toBe('20');
  });

  it('chooses the second box from level 6', async () => {
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6] });
    await tap(TEXT.prizeTabs.box);

    for (const style of BOX_STYLES) expect(prize(STYLE_NAMES[style]).hasAttribute('aria-disabled')).toBe(false);

    await tap(STYLE_NAMES.print);

    expect(savedProfile()).toMatchObject({ boxStyle: 'print', secondStyle: 'print' });
    expect(prize(TEXT.lockedPrize(STYLE_NAMES.tin, 11)).getAttribute('aria-disabled')).toBe('true');

    await tap(STYLE_NAMES.cardboard);

    expect(savedProfile()).toMatchObject({ boxStyle: 'cardboard', secondStyle: 'print' });
  });

  it('keeps items and hearts when the box style changes', async () => {
    const slots = ['cat', 'die', null, null, 'yarn', null] as const;
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6], slots });
    await tap(TEXT.prizeTabs.box);
    await tap(STYLE_NAMES.tin);

    expect(savedProfile()).toMatchObject({ boxStyle: 'tin', slots });
    expect(places()[0].getAttribute('aria-label')).toBe(ITEM_NAMES.cat);
  });

  it('keeps the pawn of a saved game', async () => {
    const saved = createSnakes('small', [
      { kind: 'profile', profileId: anna.id, avatar: anna.avatar, pawn: anna.pawn },
      { kind: 'bot', avatar: 'cow', pawn: 'wood-cow' },
    ]);
    const savedGames = { snakes: saved, goose: null, memory: null };
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[2], savedGames });
    await tap(TEXT.prizeTabs.pawn);
    await tap(pawnName('wood-car'));

    expect(savedProfile().pawn).toBe('wood-car');
    expect(savedProfile().savedGames).toEqual(savedGames);
  });

  it('goes back to the lid when the child is gone', async () => {
    const { store } = await openBackpack();

    await act(() => store.update((data) => ({ ...data, profiles: [] })));

    expect(screen.getByRole('heading', { name: TEXT.appName })).toBeDefined();
    expect(backpack()).toBeNull();
  });

  it('shows the choice when saving fails', async () => {
    saveData({ profiles: [celebrated({ ...anna, stars: STARS_FOR_LEVEL[3] })] });
    const tap = createTapper();
    renderApp(makeFullStorage());
    await tap('Anna');
    await tap(TEXT.myProfile);
    await tap(TEXT.myBackpack);
    await tap(TEXT.prizeTabs.frame);
    await tap(FRAME_NAMES.rope);

    expect(prize(FRAME_NAMES.rope).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe(TEXT.storageProblems['not-saved']);
  });

  it('ignores a leftover tap', async () => {
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[3] });

    await fireEvent.click(screen.getByRole('button', { name: TEXT.prizeTabs.frame }));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.back }));

    expect(title()).toBeDefined();
    expect(prize(TEXT.prizeTabs.item).getAttribute('aria-pressed')).toBe('true');

    await fireEvent.click(shelfItem(ITEM_NAMES.cat));
    await fireEvent.click(places()[0]);

    expect(savedProfile().slots).toEqual(anna.slots);
    expect(places()[0].getAttribute('aria-pressed')).toBe('false');

    await tap(TEXT.prizeTabs.frame);
    vi.mocked(performance.now).mockReturnValue(0);
    await fireEvent.click(prize(FRAME_NAMES.rope));

    expect(savedProfile().frame).toBe('plain');
  });

  it('shows the hearts and saves the places', async () => {
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6], slots: fullSlots });
    const heart = (name: string) => shelfItem(name).querySelector('.heart')!;

    expect(shelfItem(ITEM_NAMES.die).getAttribute('aria-pressed')).toBe('true');
    expect(heart(ITEM_NAMES.die).hasAttribute('data-full')).toBe(true);
    expect(heart(ITEM_NAMES.crown).hasAttribute('data-full')).toBe(false);
    expect(status()).toBe('');

    await tap(shelfItem(ITEM_NAMES.crown));

    expect(status()).toBe(TEXT.slotsFull);
    expect(shelfItem(ITEM_NAMES.crown).hasAttribute('data-waiting')).toBe(true);
    expect(backpack().querySelector('.backpack-slots')!.hasAttribute('data-waiting')).toBe(true);

    await tap(places()[1]);

    expect(savedProfile().slots).toEqual(['die', 'crown', 'yarn', 'cow', 'dragon', 'rocket']);
    expect(places()[1].getAttribute('aria-label')).toBe(ITEM_NAMES.crown);
    expect(shelfItem(ITEM_NAMES.cat).getAttribute('aria-pressed')).toBe('false');
    expect(status()).toBe('');

    await tap(shelfItem(ITEM_NAMES.die));
    await tap(TEXT.prizeTabs.frame);
    await tap(places()[0]);

    expect(prize(TEXT.prizeTabs.item).getAttribute('aria-pressed')).toBe('true');
  });

  it('cancels when touching elsewhere', async () => {
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6], slots: fullSlots });
    const elsewhere = [title(), backpack().querySelector('.backpack-shelf')!, prize(TEXT.prizeTabs.item)];

    for (const target of elsewhere) {
      await tap(shelfItem(ITEM_NAMES.crown));
      await tap(target);
      expect(status()).toBe('');

      await tap(places()[0]);
      expect(places()[0].getAttribute('aria-pressed')).toBe('true');
      await tap(target);
      expect(places()[0].getAttribute('aria-pressed')).toBe('false');
    }

    expect(savedProfile().slots).toEqual(fullSlots);
  });

  it('cancels with Escape', async () => {
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6], slots: fullSlots });
    await tap(shelfItem(ITEM_NAMES.crown));
    await fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(status()).toBe('');

    await tap(places()[0]);
    await fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(places()[0].getAttribute('aria-pressed')).toBe('false');
    expect(savedProfile().slots).toEqual(fullSlots);
  });

  it('saves a dragged item and drops the place in hand', async () => {
    stubPointerOver(1);
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6], slots: fullSlots });
    await tap(places()[2]);
    await slide(places()[0]);

    expect(places()[2].getAttribute('aria-pressed')).toBe('false');

    await release(places()[0]);

    expect(savedProfile().slots).toEqual(['cat', 'die', 'yarn', 'cow', 'dragon', 'rocket']);
  });

  it('starts no drag while an item waits', async () => {
    stubPointerOver(1);
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6], slots: fullSlots });
    await tap(shelfItem(ITEM_NAMES.crown));
    await slide(places()[0]);

    expect(backpack().querySelector('.drag-picture')).toBeNull();

    await release(places()[0]);

    expect(status()).toBe(TEXT.slotsFull);
    expect(savedProfile().slots).toEqual(fullSlots);

    await fireEvent.click(places()[0], { detail: 1 });

    expect(savedProfile().slots).toEqual(['crown', 'cat', 'yarn', 'cow', 'dragon', 'rocket']);
  });

  it('does not select a locked item', async () => {
    const { tap } = await openBackpack({ stars: STARS_FOR_LEVEL[6], slots: fullSlots });
    const locked = () => shelfItem(TEXT.lockedPrize(ITEM_NAMES.fish, 8));
    await tap(shelfItem(ITEM_NAMES.crown));
    await tap(locked());

    expect(status()).toBe('');
    expect(locked().hasAttribute('aria-pressed')).toBe(false);
    expect(locked().hasAttribute('data-waiting')).toBe(false);
    expect(locked().querySelector('.heart')).toBeNull();
    expect(savedProfile().slots).toEqual(fullSlots);
  });

  it('shows no words', async () => {
    const { tap } = await openBackpack();
    const main = within(backpack());

    for (const tab of Object.values(TEXT.prizeTabs)) {
      await tap(tab);
      expect(backpack().textContent).toMatch(/^\d*$/);
      for (const button of main.getAllByRole('button')) expect(button.getAttribute('aria-label')).toBeTruthy();
    }
  });
});
