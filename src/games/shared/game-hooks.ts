import { useRef } from 'preact/hooks';
import { useSound } from '../../audio/sound-context';
import type { SoundId } from '../../audio/synth';
import { isPageShown } from '../../ui/page-visibility';

/**
 * Returns a sound player that stays quiet while the page is hidden.
 */
export function useShownSound(): (id: SoundId) => void {
  const sound = useSound();

  return (id) => {
    if (isPageShown()) sound.play(id);
  };
}

/**
 * Guards of a game screen: `isBusy` is for the screen to hold while a turn is being shown, `hasLeft` turns true
 * once the screen is left, and `leaveOnce` calls `onLeave` at most once.
 */
export function useGameGuards(onLeave: () => void) {
  const isBusy = useRef(false);
  const hasLeft = useRef(false);

  function leaveOnce() {
    if (hasLeft.current) return;
    hasLeft.current = true;
    onLeave();
  }

  return { isBusy, hasLeft, leaveOnce };
}
