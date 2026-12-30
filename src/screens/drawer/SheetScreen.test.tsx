import { act, fireEvent, screen, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sheetAddress } from '../../app/router';
import { SHEETS } from '../../content/sheets';
import { TEXT } from '../../content/text.it';
import type { SheetId } from '../../data/model';
import { createTapper, makeProfiles, renderWithStore } from '../../test/render-app';
import { artUrl } from '../../ui/art-images';
import { SheetScreen } from './SheetScreen';

vi.mock('../../ui/art-images', () => ({ artUrl: vi.fn() }));

const [anna] = makeProfiles('Anna');

function openSheet(id: SheetId = 'recipe-1') {
  const tap = createTapper();
  const onBack = vi.fn();
  const view = renderWithStore(<SheetScreen id={id} profile={anna} onBack={onBack} />);
  return { ...view, tap, onBack, sheet: within(view.container as HTMLElement) };
}

function openSheetWithPicture() {
  vi.mocked(artUrl).mockImplementation((kind) => (kind === 'sheet' ? '/sheet.webp' : undefined));
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false);
  const view = openSheet();
  return { ...view, picture: document.querySelector<HTMLImageElement>('.print-page img')! };
}

const button = (name: string) => screen.getByRole('button', { name });

describe('SheetScreen', () => {
  let print: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    print = vi.fn<() => void>();
    vi.stubGlobal('print', print);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.mocked(artUrl).mockReset();
    Reflect.deleteProperty(navigator, 'standalone');
    Reflect.deleteProperty(navigator, 'clipboard');
    localStorage.clear();
  });

  function openInHomeApp(writeText?: (text: string) => Promise<void>) {
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    if (writeText) Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    return openSheet();
  }

  const fullAddress = `${window.location.origin}/${sheetAddress('recipe-1')}`;

  it('shows the allergens of a recipe', () => {
    const { sheet } = openSheet('recipe-1');

    expect(sheet.getByText('Allergeni: glutine, latte')).toBeDefined();
    expect(sheet.queryByText(TEXT.adultNeeded)).toBeNull();
  });

  it('asks for an adult when scissors are needed', () => {
    const { sheet } = openSheet('craft-1');

    expect(sheet.getByText(TEXT.adultNeeded)).toBeDefined();
    expect(sheet.getByText(TEXT.adultScissors)).toBeDefined();
  });

  it('shows only the title and the picture of a coloring sheet', () => {
    const { container } = openSheet('coloring-1');

    expect(container.querySelector('.sheet-text')!.textContent).toBe(SHEETS['coloring-1'].title);
    expect(container.querySelector('.sheet-text .artwork')).not.toBeNull();
  });

  it('puts the same sheet and the address of the game on the page to print', () => {
    const { container } = openSheet();
    const page = document.querySelector('body > .print-page')!;

    expect(page.querySelector('.sheet-text')!.innerHTML).toBe(container.querySelector('.sheet-text')!.innerHTML);
    expect(page.textContent).toContain(TEXT.gameAddress);
  });

  it('prints once on a double tap', async () => {
    const { tap } = openSheet();

    await fireEvent.click(button(TEXT.print));
    expect(print).not.toHaveBeenCalled();

    await tap(TEXT.print);
    await fireEvent.click(button(TEXT.print));
    expect(print).toHaveBeenCalledTimes(1);

    await tap(TEXT.print);
    expect(print).toHaveBeenCalledTimes(2);
  });

  it('waits for the picture before printing', async () => {
    const { tap, picture } = openSheetWithPicture();

    await tap(TEXT.print);
    await tap(TEXT.print);
    expect(print).not.toHaveBeenCalled();

    await fireEvent.load(picture);
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('prints when the picture fails', async () => {
    const { tap, picture } = openSheetWithPicture();

    await tap(TEXT.print);
    await fireEvent.error(picture);

    expect(print).toHaveBeenCalledTimes(1);
  });

  it('does not print a sheet left while waiting for its picture', async () => {
    const { tap, picture, unmount } = openSheetWithPicture();

    await tap(TEXT.print);
    unmount();
    await fireEvent.load(picture);

    expect(print).not.toHaveBeenCalled();
    expect(document.querySelector('.print-page')).toBeNull();
  });

  it('prints once without the picture when it never settles', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { tap, picture } = openSheetWithPicture();

    await tap(TEXT.print);
    vi.advanceTimersByTime(2999);
    await tap(TEXT.print);
    expect(print).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(print).toHaveBeenCalledTimes(1);

    await fireEvent.click(button(TEXT.print));
    await fireEvent.load(picture);
    vi.advanceTimersByTime(3000);
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('does not print again at the time limit when the picture has loaded', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { tap, picture } = openSheetWithPicture();

    await tap(TEXT.print);
    await fireEvent.load(picture);
    vi.advanceTimersByTime(3000);

    expect(print).toHaveBeenCalledTimes(1);
  });

  it.each(['is closed', 'is left with the back button'])(
    'does not print at the time limit when the sheet %s',
    async (way) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const { tap, unmount } = openSheetWithPicture();

      await tap(TEXT.print);
      if (way === 'is closed') unmount();
      else await tap(TEXT.back);
      vi.advanceTimersByTime(3000);

      expect(print).not.toHaveBeenCalled();
    },
  );

  it('goes back once on a double tap', async () => {
    const { tap, onBack } = openSheet();

    await fireEvent.click(button(TEXT.back));
    expect(onBack).not.toHaveBeenCalled();

    await tap(TEXT.back);
    await tap(TEXT.back);
    await tap(TEXT.print);

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(print).not.toHaveBeenCalled();
  });

  it('shows the Safari address only in the iPhone Home app', async () => {
    const { unmount } = openSheet();
    expect(screen.queryByText(TEXT.openInSafari)).toBeNull();
    unmount();
    const writeText = vi.fn(async () => {});

    const { tap } = openInHomeApp(writeText);
    expect(screen.getByText(TEXT.openInSafari)).toBeDefined();
    expect(screen.getByText(fullAddress)).toBeDefined();
    expect(screen.getByRole('region').contains(screen.getByText(fullAddress))).toBe(true);
    await tap(TEXT.copy);

    expect(writeText).toHaveBeenCalledExactlyOnceWith(fullAddress);
    expect(await screen.findByText(TEXT.copied)).toBeDefined();
  });

  it('ignores a leftover tap on the copy button', async () => {
    const writeText = vi.fn(async () => {});
    const { tap } = openInHomeApp(writeText);

    await fireEvent.click(button(TEXT.copy));
    expect(writeText).not.toHaveBeenCalled();

    await tap(TEXT.copy);
    expect(writeText).toHaveBeenCalledOnce();
  });

  it.each([
    ['is refused', () => Promise.reject(new Error('refused'))],
    ['is missing', undefined],
  ])('selects the address when copying fails because the clipboard %s', async (_, writeText) => {
    const { tap } = openInHomeApp(writeText);

    await act(() => tap(TEXT.copy));

    expect(await screen.findByText(TEXT.copyByHand)).toBeDefined();
    expect(window.getSelection()!.toString()).toBe(fullAddress);
  });
});
