import type { AppData } from '../data/model';
import { updateProfile } from '../data/profiles';

/**
 * Development helper: returns the data with the stars of one profile set to the `?stars=NN` of the address, or the
 * same data when it holds no whole number from 0 up.
 */
export function withDevStars(data: AppData, profileId: string, search: string): AppData {
  const text = new URLSearchParams(search).get('stars');
  if (text === null || !/^\d+$/.test(text) || !Number.isSafeInteger(Number(text))) return data;
  return updateProfile(data, profileId, (profile) => ({ ...profile, stars: Number(text) }));
}
