import type { Random } from '../games/shared/random';

/**
 * Repeatable random source for tests: the same seed gives the same values.
 */
export function createSequence(seed: number): Random {
  let current = seed;
  return () => {
    current = (current * 48271) % 2147483647;
    return current / 2147483647;
  };
}
