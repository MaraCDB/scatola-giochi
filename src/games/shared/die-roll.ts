import type { Random } from './random';

const DIE_FACES = 6;

/**
 * Rolls a die from 1 to 6, given a random source that returns values from 0 up to, but not including, 1.
 */
export function rollDie(random: Random): number {
  return 1 + Math.floor(random() * DIE_FACES);
}
