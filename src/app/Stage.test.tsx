import { render, renderHook } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMedia } from '../test/media';
import { createTapper, makeProfiles, renderApp, saveData } from '../test/render-app';
import { PORTRAIT_QUERY, TABLET_FRAME_QUERY } from '../ui/media';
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

  it('holds every screen of the app', () => {
    const { container } = renderApp();

    expect(container.querySelector('.stage-content > main')).not.toBeNull();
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
