import { useLayoutEffect } from 'preact/hooks';
import { usePageVisibility } from './page-visibility';
import { usePaused } from './pause';

/**
 * Calls `action` once, `delayMs` from now; `null` waits for nothing, and so does a paused app. The count starts again
 * when `delayMs` or `restartKey` change or the pause ends, and the `action` called is the one of the render that started
 * the count.
 */
export function useTimeout(action: () => void, delayMs: number | null, restartKey: unknown): void {
  const runningDelayMs = usePaused() ? null : delayMs;

  useLayoutEffect(() => {
    if (runningDelayMs === null) return;
    const timer = setTimeout(action, runningDelayMs);
    return () => clearTimeout(timer);
  }, [runningDelayMs, restartKey]);
}

/**
 * A `useTimeout` that counts only while the page is visible, and starts from the whole delay when it comes back.
 */
export function useVisibleTimeout(action: () => void, delayMs: number | null, restartKey: unknown): void {
  const isPageVisible = usePageVisibility();
  useTimeout(action, isPageVisible ? delayMs : null, restartKey);
}
