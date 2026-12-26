import { useCallback, useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Returns a ref for the element that takes the focus each time `view` changes, so keyboard and screen reader users
 * do not fall back to the page body. With `isAppStart` the first view is left alone.
 */
export function useViewFocus(view: string, isAppStart = false) {
  const target = useRef<HTMLElement | null>(null);
  const isSkipped = useRef(isAppStart);

  useLayoutEffect(() => {
    if (!isSkipped.current) target.current?.focus();
    isSkipped.current = false;
  }, [view]);

  return useCallback((element: HTMLElement | null) => {
    target.current = element;
  }, []);
}
