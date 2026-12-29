import { REWARDS, rewardKey, type Reward } from '../content/rewards';
import type { Profile } from '../data/model';
import { starProgress } from './levels';

const LAST_PRIZE_LEVEL = Math.max(...Object.keys(REWARDS).map(Number));
const MAX_PARTIES_WITHOUT_PRIZES = 10;

function levelsBetween(first: number, last: number): number[] {
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);
}

/**
 * Parties still to be shown, in level order: the levels passed since the last one and the prizes added to older ones.
 * The sheets wait for their drawer, and the third box for the choice of the second. Past the last prize only the latest
 * levels are kept.
 */
export function pendingCelebration(profile: Profile): { level: number; rewards: Reward[] }[] {
  const { level } = starProgress(profile.stars);
  const celebrated = new Set(profile.celebratedRewards);
  const isWaiting = (reward: Reward) =>
    reward.kind === 'sheet' || (reward.kind === 'boxStyle' && reward.id === 'third' && profile.secondStyle === null);
  const firstWithoutPrizes = Math.max(
    profile.celebratedLevel + 1,
    LAST_PRIZE_LEVEL + 1,
    level - MAX_PARTIES_WITHOUT_PRIZES + 1,
  );
  const levels = [...levelsBetween(2, Math.min(level, LAST_PRIZE_LEVEL)), ...levelsBetween(firstWithoutPrizes, level)];

  return levels.flatMap((at) => {
    const rewards = (REWARDS[at] ?? []).filter((reward) => !celebrated.has(rewardKey(reward)) && !isWaiting(reward));
    return rewards.length > 0 || at > profile.celebratedLevel ? [{ level: at, rewards }] : [];
  });
}

/**
 * One party still to be shown: its level and the prizes to hand over.
 */
export type Party = ReturnType<typeof pendingCelebration>[number];

/**
 * Returns the profile with one pending party recorded as shown, or the same profile when that level has none.
 */
export function markCelebrated(profile: Profile, level: number): Profile {
  const party = pendingCelebration(profile).find((pending) => pending.level === level);
  if (!party) return profile;
  return {
    ...profile,
    celebratedLevel: Math.max(profile.celebratedLevel, level),
    celebratedRewards: [...profile.celebratedRewards, ...party.rewards.map(rewardKey)],
  };
}
