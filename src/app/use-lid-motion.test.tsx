import { act, render } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMedia } from '../test/media';
import { PauseContext } from '../ui/pause';
import type { Route, Screen } from './router';
import { LID_MOTION_MS, useLidMotion } from './use-lid-motion';

const picker: Route = { screen: { name: 'picker' }, profileId: null };
const newProfile: Route = { screen: { name: 'new-profile' }, profileId: null };
const box: Route = { screen: { name: 'box' }, profileId: 'anna' };
const setup: Route = { screen: { name: 'setup', game: 'snakes' }, profileId: 'anna' };

function renderLidMotion(first: Route) {
  const renders: ReturnType<typeof useLidMotion>[] = [];

  function Probe({ route }: { route: Route }) {
    renders.push(useLidMotion(route));
    return null;
  }

  const view = (route: Route, isPaused: boolean) => (
    <PauseContext.Provider value={isPaused}>
      <Probe route={route} />
    </PauseContext.Provider>
  );
  let current = first;
  const { rerender } = render(view(first, false));

  return {
    renders,
    latest: () => renders.at(-1)!,
    go(route: Route) {
      current = route;
      rerender(view(route, false));
    },
    pause: (isPaused: boolean) => rerender(view(current, isPaused)),
  };
}

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe('useLidMotion', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([picker, box])('stays still on the first screen', async (route) => {
    const lid = renderLidMotion(route);

    expect(lid.latest()).toEqual({ motion: null, boxProfileId: route.profileId, visit: 0 });
  });

  it.each([picker, newProfile])('opens from $screen.name, already in the first render', async (from) => {
    const lid = renderLidMotion(from);
    const rendersBefore = lid.renders.length;

    lid.go(box);

    expect(lid.renders[rendersBefore]).toEqual({ motion: 'opening', boxProfileId: 'anna', visit: 1 });
    await advance(LID_MOTION_MS - 1);
    expect(lid.latest().motion).toBe('opening');
    await advance(1);
    expect(lid.latest()).toEqual({ motion: null, boxProfileId: 'anna', visit: 1 });
  });

  it('closes on the way to the picker, keeping the box of the child who leaves until the end', async () => {
    const lid = renderLidMotion(box);
    const rendersBefore = lid.renders.length;

    lid.go(picker);

    expect(lid.renders[rendersBefore]).toEqual({ motion: 'closing', boxProfileId: 'anna', visit: 0 });
    await advance(LID_MOTION_MS - 1);
    expect(lid.latest().motion).toBe('closing');
    await advance(1);
    expect(lid.latest()).toEqual({ motion: null, boxProfileId: null, visit: 0 });
  });

  it.each<[Screen['name'], Route, Route]>([
    ['setup', setup, box],
    ['box', box, setup],
    ['new-profile', picker, newProfile],
    ['picker', newProfile, picker],
    ['picker', setup, picker],
  ])('stays still on the way to %s', (_name, from, to) => {
    const lid = renderLidMotion(from);

    lid.go(to);

    expect(lid.latest()).toEqual({ motion: null, boxProfileId: to.profileId, visit: 0 });
  });

  it('changes at once with reduced motion', () => {
    stubMedia('(prefers-reduced-motion: reduce)');
    const lid = renderLidMotion(picker);

    lid.go(box);
    expect(lid.latest()).toEqual({ motion: null, boxProfileId: 'anna', visit: 1 });

    lid.go(picker);
    expect(lid.latest()).toEqual({ motion: null, boxProfileId: null, visit: 1 });
  });

  it('ends the opening at once on a change of route, and moves again on the next change', async () => {
    const lid = renderLidMotion(picker);
    lid.go(box);
    await advance(400);
    const rendersBefore = lid.renders.length;

    lid.go(picker);
    expect(lid.renders[rendersBefore]).toEqual({ motion: null, boxProfileId: null, visit: 1 });

    lid.go(box);
    expect(lid.latest()).toEqual({ motion: 'opening', boxProfileId: 'anna', visit: 2 });
    await advance(LID_MOTION_MS - 1);
    expect(lid.latest().motion).toBe('opening');
    await advance(1);
    expect(lid.latest().motion).toBeNull();
  });

  it('ends the closing at once on the way back to the box, which counts as a new visit', async () => {
    const lid = renderLidMotion(box);
    lid.go(picker);
    await advance(400);

    lid.go(box);

    expect(lid.latest()).toEqual({ motion: null, boxProfileId: 'anna', visit: 1 });
  });

  it('stops at once when a game is chosen during the opening', () => {
    const lid = renderLidMotion(picker);
    lid.go(box);

    lid.go(setup);

    expect(lid.latest()).toEqual({ motion: null, boxProfileId: 'anna', visit: 1 });
  });

  it('holds the motion while the app is paused and counts again after', async () => {
    const lid = renderLidMotion(picker);
    lid.go(box);
    await advance(400);

    lid.pause(true);
    await advance(LID_MOTION_MS * 2);
    expect(lid.latest().motion).toBe('opening');

    lid.pause(false);
    await advance(LID_MOTION_MS - 1);
    expect(lid.latest().motion).toBe('opening');
    await advance(1);
    expect(lid.latest().motion).toBeNull();
  });
});
