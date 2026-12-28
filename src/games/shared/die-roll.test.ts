import { describe, expect, it } from 'vitest';
import { rollDie } from './die-roll';

describe('rollDie', () => {
  it.each([
    [0, 1],
    [0.17, 2],
    [0.5, 4],
    [0.999999, 6],
  ])('turns %f into %i', (value, face) => {
    expect(rollDie(() => value)).toBe(face);
  });
});
