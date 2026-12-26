import { useLayoutEffect } from 'preact/hooks';
import { usePageVisibility } from './page-visibility';

/**
 * Calls `action` once, `delayMs` from now; `null` waits for nothing. The count starts again when `delayMs` or
 * `restartKey` change, and the `action` called is the one of the render that started the count.
 */
export function useTimeout(action: () => void, delayMs: number | null, restartKey: unknown): void {
  useLayoutEffect(() => {
    if (delayMs === null) return;
    const timer = setTimeout(action, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, restartKey]);
}

/**
 * A `useTimeout` that counts only while the page is visible, and starts from the whole delay when it comes back.
 */
export function useVisibleTimeout(action: () => void, delayMs: number | null, restartKey: unknown): void {
  const isPageVisible = usePageVisibility();
  useTimeout(action, isPageVisible ? delayMs : null, restartKey);
}
