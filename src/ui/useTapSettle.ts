import { useCallback, useLayoutEffect, useRef } from 'preact/hooks';

const TAP_SETTLE_MS = 400;

/**
 * Returns a check that is true for a short time after `view` appears, when a tap is likely the second one of a double
 * tap made on the previous view. With `isAppStart` the first view reacts at once.
 */
export function useTapSettle(view: string, isAppStart = false) {
  const readyAt = useRef(0);
  const isSkipped = useRef(isAppStart);

  useLayoutEffect(() => {
    if (!isSkipped.current) readyAt.current = performance.now() + TAP_SETTLE_MS;
    isSkipped.current = false;
  }, [view]);

  return useCallback(() => performance.now() < readyAt.current, []);
}
