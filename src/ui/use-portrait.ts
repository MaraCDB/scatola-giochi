import { useLayoutEffect, useState } from 'preact/hooks';

const PORTRAIT_QUERY = '(orientation: portrait)';

/**
 * Tells whether the screen is taller than wide, rendering again each time it changes.
 */
export function usePortrait(): boolean {
  const [isPortrait, setIsPortrait] = useState(() => window.matchMedia?.(PORTRAIT_QUERY).matches === true);

  useLayoutEffect(() => {
    const query = window.matchMedia?.(PORTRAIT_QUERY);
    if (!query) return;
    const update = () => setIsPortrait(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return isPortrait;
}
