import { act, fireEvent, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LidMotion } from '../../app/use-lid-motion';
import { SoundContext } from '../../audio/sound-context';
import { REWARDS } from '../../content/rewards';
import { ITEM_NAMES, pawnName, STYLE_NAMES, TEXT } from '../../content/text.it';
import type { BoxStyle, Profile } from '../../data/model';
import { StoreContext } from '../../data/store-context';
import type { Party } from '../../progress/celebration';
import { createTapper, makeProfiles, renderWithStore } from '../../test/render-app';
import { INTO_BACKPACK_MS, PartyScreen } from './PartyScreen';

const [anna] = makeProfiles('Anna');

const partyOf = (level: number): Party => ({ level, rewards: [...(REWARDS[level] ?? [])] });
const sheetPartyOf = (level: number): Party => ({
  level,
  rewards: partyOf(level).rewards.filter((reward) => reward.kind === 'sheet'),
});

function renderParty(party: Party, changes: Partial<Profile> = {}, lidMotion: LidMotion = null) {
  const tap = createTapper();
  const sound = { unlock: vi.fn(), play: vi.fn(), setMuted: vi.fn(), setVolume: vi.fn() };
  const onChange = vi.fn<(change: (profile: Profile) => Profile) => void>();
  const onDone = vi.fn();
  const onLeave = vi.fn();
  const element = (profile: Profile, motion: LidMotion) => (
    <SoundContext.Provider value={sound}>
      <PartyScreen
        profile={profile}
        party={party}
        lidMotion={motion}
        onChange={onChange}
        onDone={onDone}
        onLeave={onLeave}
      />
    </SoundContext.Provider>
  );
  const view = renderWithStore(element({ ...anna, ...changes }, lidMotion));
  const show = (nextChanges: Partial<Profile>, motion: LidMotion = null) =>
    view.rerender(
      <StoreContext.Provider value={view.store}>
        {element({ ...anna, ...nextChanges }, motion)}
      </StoreContext.Provider>,
    );
  const played = (id: string) => sound.play.mock.calls.filter(([played]) => played === id).length;
  return { ...view, tap, show, played, onChange, onDone, onLeave };
}

const parcels = () => [...document.querySelectorAll('.parcel')];
const parcelNames = () => parcels().map((parcel) => parcel.getAttribute('aria-label'));
const closedParcel = (number: number) => screen.getByRole('button', { name: TEXT.openParcel(number) });
const playButton = () => screen.queryByRole('button', { name: TEXT.next });
const status = () => screen.getByRole('status').textContent;
const intoPrizes = () => document.querySelectorAll('.into-prize');
const places = () => [...document.querySelectorAll<HTMLElement>('.into')].map((into) => into.dataset.place);
const prizesInto = (place: string) => document.querySelectorAll(`.into[data-place="${place}"] .into-prize`);
const sheetPictures = () => document.querySelectorAll('.page-card [data-kind="sheet"]');
const boxLooks = () => [...document.querySelectorAll<HTMLElement>('.parcel .toy-box')].map((box) => box.dataset.look);

const boxChoices = () => [...document.querySelectorAll('.choose-box')];
const boxChoiceNames = () => boxChoices().map((choice) => choice.getAttribute('aria-label'));
const pressedBoxes = () => boxChoices().map((choice) => choice.getAttribute('aria-pressed'));
const boxCard = (style: BoxStyle) => screen.getByRole('button', { name: STYLE_NAMES[style] });
const levelSix = { stars: 30 };

async function reachBoxChoice(changes: Partial<Profile> = levelSix) {
  const view = renderParty(partyOf(6), changes);
  await openAll(view.tap);
  await view.tap(TEXT.next);
  return view;
}

async function openAll(tap: ReturnType<typeof createTapper>) {
  for (const parcel of parcels()) await tap(parcel);
}

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const showPage = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  return act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

function visibleText() {
  const copy = document.body.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('.visually-hidden, .goose-sign').forEach((node) => node.remove());
  return copy.textContent;
}

const useFakeClock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

describe('PartyScreen', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows one closed parcel for each prize', () => {
    renderParty(partyOf(5));

    expect(parcelNames()).toEqual([1, 2, 3, 4].map(TEXT.openParcel));
    expect(screen.getByRole('heading', { level: 1, name: 'Anna, livello 5!' })).toBe(document.activeElement);
    expect(screen.getByRole('button', { name: TEXT.backToBox })).toBeTruthy();
    expect(status()).toBe('');
  });

  it('opens the parcels in any order', async () => {
    const { tap, played } = renderParty(partyOf(5));
    const goose = `${TEXT.gooseName}, ${TEXT.boardSizes.medium}`;

    await tap(closedParcel(3));
    expect(status()).toBe(goose);
    await tap(closedParcel(1));
    expect(status()).toBe(ITEM_NAMES.dragon);
    await tap(closedParcel(4));
    await tap(closedParcel(2));

    expect(parcelNames()).toEqual([
      ITEM_NAMES.dragon,
      `${TEXT.snakesName}, ${TEXT.boardSizes.medium}`,
      goose,
      TEXT.printableSheet,
    ]);
    expect(parcels().map((parcel) => parcel.getAttribute('aria-disabled'))).toEqual(['true', 'true', 'true', 'true']);
    expect(played('pop')).toBe(4);
  });

  it('gives the sheet its own parcel', async () => {
    const { tap } = renderParty(partyOf(2));

    await tap(closedParcel(2));

    expect(status()).toBe(TEXT.printableSheet);
    expect(sheetPictures()).toHaveLength(1);
    expect(parcels()[1].contains(sheetPictures()[0])).toBe(true);
  });

  it('shows five parcels at level 10', async () => {
    const { tap } = renderParty(partyOf(10));

    expect(parcelNames()).toEqual([1, 2, 3, 4, 5].map(TEXT.openParcel));
    expect(document.querySelector<HTMLElement>('.parcels')!.dataset.count).toBe('5');
    const papers = parcels().map((parcel) => parcel.querySelector('.parcel-picture > path')!.getAttribute('fill'));
    expect(papers[4]).toBe(papers[0]);
    expect(new Set(papers).size).toBe(4);
    await openAll(tap);

    expect(playButton()).toBeTruthy();
  });

  it('puts the prize in the place of the opened parcel', async () => {
    const { tap } = renderParty(partyOf(2));
    const parcel = closedParcel(1);
    expect(parcel.querySelector('.parcel-picture')).not.toBeNull();

    await tap(parcel);

    expect(parcel.querySelector('.parcel-picture')).toBeNull();
    expect(parcel.querySelector('.parcel-prize')).not.toBeNull();
    expect(closedParcel(2).querySelector('.parcel-picture')).not.toBeNull();
  });

  it('shows the play button only when all are open', async () => {
    const { tap } = renderParty(partyOf(2));

    expect(playButton()).toBeNull();
    await tap(closedParcel(1));
    expect(playButton()).toBeNull();
    await tap(closedParcel(2));
    expect(playButton()).toBeNull();
    await tap(closedParcel(3));

    expect(playButton()).toBeTruthy();
    expect(parcelNames()).toEqual([ITEM_NAMES.cat, TEXT.printableSheet, pawnName('wood-car')]);
  });

  it('counts a double tap on a parcel once', async () => {
    const { tap, played } = renderParty(partyOf(2));
    const parcel = closedParcel(1);

    await tap(parcel);
    await tap(parcel);

    expect(played('pop')).toBe(1);
    expect(playButton()).toBeNull();
  });

  it('ignores a leftover tap', async () => {
    const { onLeave, played } = renderParty(partyOf(2));

    await fireEvent.click(closedParcel(1));
    await fireEvent.click(screen.getByRole('button', { name: TEXT.backToBox }));

    expect(parcelNames()).toEqual([1, 2, 3].map(TEXT.openParcel));
    expect(played('pop')).toBe(0);
    expect(onLeave).not.toHaveBeenCalled();
  });

  it('puts the prizes away and ends after two seconds', async () => {
    useFakeClock();
    const { tap, onDone } = renderParty(partyOf(2));
    await openAll(tap);

    await tap(TEXT.next);
    expect(intoPrizes()).toHaveLength(3);
    expect(parcels()).toHaveLength(0);
    expect(playButton()).toBeNull();

    await showPage('hidden');
    await advance(INTO_BACKPACK_MS);
    await showPage('visible');
    await advance(INTO_BACKPACK_MS - 1);
    expect(onDone).not.toHaveBeenCalled();
    await advance(1);

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('puts the sheet into the drawer and the rest into the backpack', async () => {
    const { tap } = renderParty(partyOf(4));
    await openAll(tap);

    await tap(TEXT.next);

    expect(places()).toEqual(['backpack', 'drawer']);
    expect(prizesInto('backpack')).toHaveLength(3);
    expect(prizesInto('drawer')).toHaveLength(1);
    expect(prizesInto('drawer')[0].contains(sheetPictures()[0])).toBe(true);
    expect(sheetPictures()).toHaveLength(1);
    expect(status()).toBe(TEXT.prizesAndSheetPutAway);
  });

  it('shows only the drawer for a lone sheet', async () => {
    useFakeClock();
    const { tap, onDone } = renderParty(sheetPartyOf(4));
    await openAll(tap);

    await tap(TEXT.next);

    expect(places()).toEqual(['drawer']);
    expect(prizesInto('drawer')).toHaveLength(1);
    expect(status()).toBe(TEXT.sheetIntoDrawer);
    expect(onDone).not.toHaveBeenCalled();
    await advance(INTO_BACKPACK_MS);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows only the backpack without a sheet', async () => {
    const { tap } = renderParty(partyOf(3));
    await openAll(tap);

    await tap(TEXT.next);

    expect(places()).toEqual(['backpack']);
    expect(status()).toBe(TEXT.prizesIntoBackpack);
  });

  it('keeps the boards out of the backpack', async () => {
    const { tap } = renderParty(partyOf(5));
    await openAll(tap);

    await tap(TEXT.next);

    expect(prizesInto('backpack')).toHaveLength(1);
    expect(document.querySelector('.into .party-board')).toBeNull();
  });

  it('ends at once without prizes', async () => {
    const boardsOnly = { level: 5, rewards: partyOf(5).rewards.filter((reward) => reward.kind === 'size') };

    for (const party of [{ level: 21, rewards: [] }, boardsOnly]) {
      const { tap, onDone, unmount } = renderParty(party);
      await openAll(tap);
      await tap(TEXT.next);

      expect(onDone).toHaveBeenCalledTimes(1);
      expect(document.querySelector('.into')).toBeNull();
      unmount();
    }
  });

  it('has no parcel for a second box already chosen', async () => {
    const chosen = renderParty(partyOf(6), { secondStyle: 'tin' });
    expect(parcels()).toHaveLength(3);
    chosen.unmount();

    const { tap, show } = renderParty(partyOf(6));
    show({ secondStyle: 'tin' });
    expect(parcels()).toHaveLength(4);
    await tap(closedParcel(2));

    expect(status()).toBe(`${STYLE_NAMES.tin} o ${STYLE_NAMES.print}`);
    expect(boxLooks()).toEqual(['tin', 'print']);
  });

  it('shows the only box left for the third one', async () => {
    const { tap } = renderParty(partyOf(11), { secondStyle: 'tin' });

    await tap(closedParcel(2));

    expect(status()).toBe(STYLE_NAMES.print);
    expect(boxLooks()).toEqual(['print']);
  });

  it('plays the fanfare after the lid has gone', () => {
    const { show, played, container } = renderParty(partyOf(2), {}, 'closing');
    expect(played('tada')).toBe(0);
    expect(container.querySelector('main')!.hasAttribute('inert')).toBe(true);

    show({});
    show({}, 'closing');
    show({});

    expect(played('tada')).toBe(1);
  });

  it('leaves only once', async () => {
    useFakeClock();
    const { tap, onDone, onLeave } = renderParty(partyOf(2));
    await openAll(tap);
    await tap(TEXT.next);

    await tap(TEXT.backToBox);
    await tap(TEXT.backToBox);
    await advance(INTO_BACKPACK_MS);

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('asks for the second box after the parcels', async () => {
    const { onDone } = await reachBoxChoice();

    expect(screen.getByRole('group', { name: TEXT.chooseStyle })).toBeTruthy();
    expect(parcels()).toHaveLength(0);
    expect(intoPrizes()).toHaveLength(0);
    expect(playButton()).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toBe(document.activeElement);
    await fireEvent.click(boxCard('tin'));
    expect(pressedBoxes()).toEqual(['false', 'false']);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('offers only the two missing boxes', async () => {
    const fromCardboard = await reachBoxChoice();
    expect(boxChoiceNames()).toEqual([STYLE_NAMES.tin, STYLE_NAMES.print]);
    fromCardboard.unmount();

    await reachBoxChoice({ ...levelSix, startStyle: 'tin', boxStyle: 'tin' });
    expect(boxChoiceNames()).toEqual([STYLE_NAMES.cardboard, STYLE_NAMES.print]);
  });

  it('marks the touched box and shows level 11 on the other', async () => {
    const atSix = await reachBoxChoice();

    await atSix.tap(boxCard('tin'));
    expect(pressedBoxes()).toEqual(['true', 'false']);
    expect(boxChoiceNames()).toEqual([STYLE_NAMES.tin, TEXT.lockedPrize(STYLE_NAMES.print, 11)]);
    expect(boxChoices().map((choice) => choice.textContent)).toEqual(['', '11']);
    expect(playButton()).toBeTruthy();
    expect(visibleText()).not.toMatch(/\p{L}/u);

    await atSix.tap(boxCard('tin'));
    await atSix.tap(boxChoices()[1]);
    expect(pressedBoxes()).toEqual(['false', 'true']);
    expect(boxChoices().map((choice) => choice.textContent)).toEqual(['11', '']);
    atSix.unmount();

    const atEleven = await reachBoxChoice({ stars: 80 });
    await atEleven.tap(boxCard('tin'));
    expect(boxChoiceNames()).toEqual([STYLE_NAMES.tin, STYLE_NAMES.print]);
    expect(boxChoices().map((choice) => choice.textContent)).toEqual(['', '']);
  });

  it('changes the box only on confirmation', async () => {
    useFakeClock();
    const { tap, show, played, onChange, onDone, container } = await reachBoxChoice();
    await tap(boxCard('print'));
    await tap(boxChoices()[0]);
    expect(onChange).not.toHaveBeenCalled();

    await tap(TEXT.next);
    expect(onChange).toHaveBeenCalledTimes(1);
    const changed = onChange.mock.calls[0][0]({ ...anna, ...levelSix });
    expect(changed).toMatchObject({ boxStyle: 'tin', secondStyle: 'tin' });
    show(changed);

    expect(container.querySelector('main')!.dataset.boxStyle).toBe('tin');
    expect(prizesInto('backpack')).toHaveLength(3);
    expect(prizesInto('drawer')).toHaveLength(1);
    expect([...document.querySelectorAll<HTMLElement>('.into .toy-box')].map((box) => box.dataset.look)).toEqual([
      'tin',
    ]);
    expect(played('tada')).toBe(1);
    await advance(INTO_BACKPACK_MS);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('does not ask when the second box is already chosen', async () => {
    await reachBoxChoice({ ...levelSix, secondStyle: 'tin' });

    expect(boxChoices()).toHaveLength(0);
    expect(intoPrizes()).toHaveLength(3);
  });

  it('goes straight to the backpack when the second box was chosen in another tab', async () => {
    const { tap, show, onChange } = renderParty(partyOf(6), levelSix);
    await openAll(tap);

    show({ ...levelSix, secondStyle: 'tin' });
    await tap(TEXT.next);

    expect(boxChoices()).toHaveLength(0);
    expect(intoPrizes()).toHaveLength(4);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves the question when the second box is chosen in another tab', async () => {
    useFakeClock();
    const { show, onChange, onDone } = await reachBoxChoice();

    show({ ...levelSix, secondStyle: 'tin' });
    expect(boxChoices()).toHaveLength(0);
    expect(intoPrizes()).toHaveLength(4);
    await advance(INTO_BACKPACK_MS);

    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('asks again when left before choosing', async () => {
    const left = await reachBoxChoice();
    await left.tap(boxCard('tin'));
    await left.tap(TEXT.backToBox);
    expect(left.onLeave).toHaveBeenCalledTimes(1);
    expect(left.onDone).not.toHaveBeenCalled();
    expect(left.onChange).not.toHaveBeenCalled();
    left.unmount();

    await reachBoxChoice();
    expect(pressedBoxes()).toEqual(['false', 'false']);
  });

  it('shows no words', async () => {
    const { tap } = renderParty(partyOf(5));
    expect(visibleText()).not.toMatch(/\p{L}/u);

    await openAll(tap);
    expect(visibleText()).not.toMatch(/\p{L}/u);

    await tap(TEXT.next);
    expect(visibleText()).not.toMatch(/\p{L}/u);
  });
});
