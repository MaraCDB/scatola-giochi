import { useRef, useState } from 'preact/hooks';
import { prefersReducedMotion } from '../ui/reduced-motion';
import { useTimeout } from '../ui/use-timeout';
import type { Route, Screen } from './router';

export const LID_MOTION_MS = 950;

export type LidMotion = 'opening' | 'closing' | null;

function isBoxOpening(from: Screen['name'], to: Screen['name']) {
  return to === 'box' && (from === 'picker' || from === 'new-profile');
}

function motionBetween(from: Screen['name'], to: Screen['name']): LidMotion {
  if (prefersReducedMotion()) return null;
  if (isBoxOpening(from, to)) return 'opening';
  return from === 'box' && to === 'picker' ? 'closing' : null;
}

/**
 * Tells how the lid of the box moves after the last change of route, already in the first render of that route.
 * A change of route during the motion ends it at once. `boxProfileId` is the child whose box is on screen, which
 * while closing is the one who leaves; `visit` counts the openings, so that a box opened again starts afresh.
 */
export function useLidMotion({ screen, profileId }: Route) {
  const [, setEndCount] = useState(0);
  const lid = useRef({
    screenName: screen.name,
    profileId,
    boxProfileId: profileId,
    motion: null as LidMotion,
    visit: 0,
  }).current;

  if (lid.screenName !== screen.name || lid.profileId !== profileId) {
    if (isBoxOpening(lid.screenName, screen.name)) lid.visit += 1;
    lid.motion = lid.motion ? null : motionBetween(lid.screenName, screen.name);
    lid.boxProfileId = lid.motion === 'closing' ? lid.profileId : profileId;
    lid.screenName = screen.name;
    lid.profileId = profileId;
  }

  useTimeout(
    () => {
      lid.motion = null;
      lid.boxProfileId = lid.profileId;
      setEndCount((count) => count + 1);
    },
    lid.motion ? LID_MOTION_MS : null,
    `${lid.motion}-${lid.visit}`,
  );

  return { motion: lid.motion, boxProfileId: lid.boxProfileId, visit: lid.visit };
}
