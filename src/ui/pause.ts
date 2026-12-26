import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

export const PauseContext = createContext(false);

/**
 * Tells whether the app is holding still, so nothing may move on by itself.
 */
export function usePaused(): boolean {
  return useContext(PauseContext);
}
