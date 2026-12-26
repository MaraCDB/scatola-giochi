import { act } from '@testing-library/preact';
import { vi } from 'vitest';

/**
 * Stubs `matchMedia` so that only the `matching` queries match. `set` changes one of them and tells its listeners.
 * Undo it with `vi.unstubAllGlobals`.
 */
export function stubMedia(...matching: string[]) {
  const matchingQueries = new Set(matching);
  const listeners = new Map<string, Set<() => void>>();

  function listenersOf(query: string) {
    const queryListeners = listeners.get(query) ?? new Set<() => void>();
    listeners.set(query, queryListeners);
    return queryListeners;
  }

  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return matchingQueries.has(query);
    },
    addEventListener: (_type: string, listener: () => void) => listenersOf(query).add(listener),
    removeEventListener: (_type: string, listener: () => void) => listenersOf(query).delete(listener),
  }));

  return {
    set(query: string, isMatching: boolean): void {
      if (isMatching) matchingQueries.add(query);
      else matchingQueries.delete(query);
      void act(() => listenersOf(query).forEach((listener) => listener()));
    },
  };
}
