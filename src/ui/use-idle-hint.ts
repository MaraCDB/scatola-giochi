import { useLayoutEffect, useState } from 'preact/hooks';
import { usePaused } from './pause';

const DEFAULT_DELAY_MS = 5000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown'] as const;

/**
 * Returns true once `delayMs` pass without a touch, click or key, while `enabled` and the app is not paused. Any of
 * them hides it again and restarts the count.
 */
export function useIdleHint(enabled: boolean, delayMs = DEFAULT_DELAY_MS): boolean {
  const [isIdle, setIsIdle] = useState(false);
  const isCounting = !usePaused() && enabled;

  useLayoutEffect(() => {
    if (!isCounting) return;
    let timer: ReturnType<typeof setTimeout>;

    function restart() {
      clearTimeout(timer);
      setIsIdle(false);
      timer = setTimeout(() => setIsIdle(true), delayMs);
    }

    restart();
    ACTIVITY_EVENTS.forEach((type) => window.addEventListener(type, restart, true));
    return () => {
      clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((type) => window.removeEventListener(type, restart, true));
      setIsIdle(false);
    };
  }, [isCounting, delayMs]);

  return isCounting && isIdle;
}
