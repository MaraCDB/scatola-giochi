import { render, renderHook, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMedia } from '../test/media';
import { createTapper, makeProfiles, renderApp, saveData } from '../test/render-app';
import { TEXT } from '../content/text.it';
import { PORTRAIT_QUERY, ROTATED_PHONE_QUERY, TABLET_FRAME_QUERY } from '../ui/media';
import { usePaused } from '../ui/pause';
import { usePortrait } from '../ui/use-portrait';
import { Stage } from './Stage';

describe('Stage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    Reflect.deleteProperty(document.documentElement, 'requestFullscreen');
  });

  it('draws the tablet only on a computer with room for it', () => {
    const media = stubMedia(TABLET_FRAME_QUERY);
    const { container } = render(<Stage>gioco</Stage>);
    expect(container.querySelector('.stage')?.hasAttribute('data-framed')).toBe(true);

    media.set(TABLET_FRAME_QUERY, false);

    expect(container.querySelector('.stage')?.hasAttribute('data-framed')).toBe(false);
  });

  it('draws no tablet where matchMedia does not exist', () => {
    const { container } = render(<Stage>gioco</Stage>);

    expect(container.querySelector('.stage')?.hasAttribute('data-framed')).toBe(false);
    expect(container.querySelector('.stage-content')?.textContent).toBe('gioco');
  });

  it('lies in landscape inside the tablet even when the window is tall', () => {
    stubMedia(TABLET_FRAME_QUERY, PORTRAIT_QUERY);

    expect(renderHook(usePortrait).result.current).toBe(false);
  });

  it('follows the window without the tablet', () => {
    const media = stubMedia(PORTRAIT_QUERY);
    const { result } = renderHook(usePortrait);
    expect(result.current).toBe(true);

    media.set(PORTRAIT_QUERY, false);

    expect(result.current).toBe(false);
  });

  it('asks to turn the phone and keeps the screen and its focus', () => {
    const media = stubMedia();
    render(
      <Stage>
        <button type="button">gioco</button>
      </Stage>,
    );
    const button = screen.getByText('gioco');
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('');
    button.focus();

    media.set(ROTATED_PHONE_QUERY, true);

    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toContain(TEXT.turnUpright);
    expect(status.closest('[inert]')).toBeNull();
    expect(button.closest('[inert]')).not.toBeNull();
    button.blur();

    media.set(ROTATED_PHONE_QUERY, false);

    expect(status.textContent).toBe('');
    expect(screen.getByText('gioco')).toBe(button);
    expect(document.activeElement).toBe(button);
  });

  it.each([
    { device: 'phone', width: 844, height: 390, isAsked: true },
    { device: 'small tablet', width: 960, height: 600, isAsked: false },
  ])('takes a $device on its side for a turned phone: $isAsked', ({ width, height, isAsked }) => {
    vi.stubGlobal('screen', { width, height });
    stubMedia(ROTATED_PHONE_QUERY);
    const { container } = render(<Stage>gioco</Stage>);

    expect(screen.queryByText(TEXT.turnUpright) !== null).toBe(isAsked);
    expect(container.querySelector('.stage-content')!.hasAttribute('inert')).toBe(isAsked);
  });

  it('pauses what it holds only while the phone is turned', () => {
    const media = stubMedia(ROTATED_PHONE_QUERY);
    function Probe() {
      return <p>{usePaused() ? 'ferma' : 'in moto'}</p>;
    }
    const { container } = render(
      <Stage>
        <Probe />
      </Stage>,
    );
    const content = container.querySelector('.stage-content')!;
    expect(content.textContent).toBe('ferma');
    expect(content.hasAttribute('inert')).toBe(true);

    media.set(ROTATED_PHONE_QUERY, false);

    expect(content.textContent).toBe('in moto');
    expect(content.hasAttribute('inert')).toBe(false);
  });

  it('holds every screen of the app', () => {
    const { container } = renderApp();

    expect(container.querySelector('.stage-content > .child-view > main')).not.toBeNull();
  });

  it('never asks for fullscreen when a box opens', async () => {
    const requestFullscreen = vi.fn();
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: requestFullscreen,
    });
    saveData({ profiles: makeProfiles('Anna') });
    renderApp();

    await createTapper()('Anna');

    expect(requestFullscreen).not.toHaveBeenCalled();
  });
});
