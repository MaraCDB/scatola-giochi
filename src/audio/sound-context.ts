import { createContext } from 'preact';
import { useContext, useLayoutEffect } from 'preact/hooks';
import type { SoundPlayer } from './sound-player';

const TOUCH_EVENTS = ['touchend', 'click', 'keydown'] as const;

const SILENT_PLAYER: SoundPlayer = {
  unlock: () => undefined,
  play: () => undefined,
  setMuted: () => undefined,
  setVolume: () => undefined,
};

export const SoundContext = createContext<SoundPlayer>(SILENT_PLAYER);

/**
 * Returns the player given by the nearest `SoundContext` provider, or a silent one.
 */
export function useSound(): SoundPlayer {
  return useContext(SoundContext);
}

/**
 * Unlocks the player at every touch, click or key of the page, before the touched control reacts, and again when the
 * page becomes visible after a first touch.
 */
export function useSoundUnlock(player: SoundPlayer): void {
  useLayoutEffect(() => {
    let hasBeenTouched = false;

    function unlockOnTouch() {
      hasBeenTouched = true;
      player.unlock();
    }

    function unlockOnReturn() {
      if (hasBeenTouched && document.visibilityState === 'visible') player.unlock();
    }

    TOUCH_EVENTS.forEach((type) => window.addEventListener(type, unlockOnTouch, true));
    document.addEventListener('visibilitychange', unlockOnReturn);
    return () => {
      TOUCH_EVENTS.forEach((type) => window.removeEventListener(type, unlockOnTouch, true));
      document.removeEventListener('visibilitychange', unlockOnReturn);
    };
  }, [player]);
}
