const FIRST_STEPS = [2, 4, 6, 8] as const;
const LATER_STEP = 10;

/**
 * Level reached with a number of stars, the stars earned inside it and those it takes to pass it.
 */
export function starProgress(stars: number): { level: number; earned: number; needed: number } {
  let remaining = stars;
  for (const [index, needed] of FIRST_STEPS.entries()) {
    if (remaining < needed) return { level: index + 1, earned: remaining, needed };
    remaining -= needed;
  }
  return {
    level: FIRST_STEPS.length + 1 + Math.floor(remaining / LATER_STEP),
    earned: remaining % LATER_STEP,
    needed: LATER_STEP,
  };
}
