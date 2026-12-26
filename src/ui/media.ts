import { useLayoutEffect, useState } from 'preact/hooks';

export const PORTRAIT_QUERY = '(orientation: portrait)';
export const TABLET_FRAME_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 800px) and (min-height: 600px)';
export const ROTATED_PHONE_QUERY =
  '(pointer: coarse) and (orientation: landscape) and (max-height: 500px) and (min-aspect-ratio: 3/2)';

/**
 * Tells whether the media query matches, rendering again each time that changes. It is `false` where `matchMedia` does
 * not exist.
 */
export function useMediaQuery(query: string): boolean {
  const [isMatching, setIsMatching] = useState(() => window.matchMedia?.(query).matches === true);

  useLayoutEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return;
    const update = () => setIsMatching(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);

  return isMatching;
}
