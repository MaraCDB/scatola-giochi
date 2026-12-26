import { useLayoutEffect, useState } from 'preact/hooks';

/**
 * Tells whether the page is on screen right now.
 */
export const isPageShown = () => document.visibilityState === 'visible';

/**
 * Same as `isPageShown`, rendering again each time it changes.
 */
export function usePageVisibility(): boolean {
  const [isVisible, setIsVisible] = useState(isPageShown);

  useLayoutEffect(() => {
    const update = () => setIsVisible(isPageShown());
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return isVisible;
}
