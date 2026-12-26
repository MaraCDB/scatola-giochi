import { PORTRAIT_QUERY, TABLET_FRAME_QUERY, useMediaQuery } from './media';

/**
 * Tells whether the app has a screen taller than wide, rendering again each time it changes. Inside the tablet frame of
 * a computer it never does.
 */
export function usePortrait(): boolean {
  const isPortrait = useMediaQuery(PORTRAIT_QUERY);
  const isFramed = useMediaQuery(TABLET_FRAME_QUERY);
  return isPortrait && !isFramed;
}
