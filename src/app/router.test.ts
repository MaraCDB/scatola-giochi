import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRouter } from './router';

const picker = { screen: { name: 'picker' }, profileId: null };

function create() {
  return createRouter(window.history, window);
}

function waitForPopState() {
  return new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
}

describe('router', () => {
  beforeEach(() => window.history.replaceState(null, '', '/'));

  it('starts on the picker even when the history entry holds another screen', () => {
    window.history.replaceState({ screen: { name: 'box' }, profileId: 'one' }, '');

    expect(create().current()).toEqual(picker);
  });

  it('keeps the profile between screens and drops it on the shared ones', () => {
    const router = create();

    router.go({ name: 'box' }, { profileId: 'one' });
    router.go({ name: 'play', game: 'memory' });
    expect(router.current()).toEqual({ screen: { name: 'play', game: 'memory' }, profileId: 'one' });

    router.go({ name: 'new-profile' });
    expect(router.current()).toEqual({ screen: { name: 'new-profile' }, profileId: null });
  });

  it('replaces the current entry when asked to', () => {
    const router = create();
    const length = window.history.length;

    router.go({ name: 'box' }, { profileId: 'one', replace: true });

    expect(window.history.length).toBe(length);
    expect(router.current().screen).toEqual({ name: 'box' });
  });

  it('goes back to the box on popstate', async () => {
    const router = create();
    const listener = vi.fn();
    router.go({ name: 'box' }, { profileId: 'one' });
    router.go({ name: 'wardrobe' });
    const unsubscribe = router.subscribe(listener);

    const popped = waitForPopState();
    router.back();
    await popped;

    expect(listener).toHaveBeenCalled();
    expect(router.current()).toEqual({ screen: { name: 'box' }, profileId: 'one' });
    unsubscribe();
  });

  it('stops calling a listener after it unsubscribes', () => {
    const router = create();
    const listener = vi.fn();
    router.subscribe(listener)();

    router.go({ name: 'box' }, { profileId: 'one' });
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(listener).not.toHaveBeenCalled();
  });

  it.each([
    'box',
    { screen: 'box' },
    { screen: { name: 'unknown' }, profileId: 'one' },
    { screen: { name: 'play', game: 'chess' }, profileId: 'one' },
    { screen: { name: 'sheet', id: 'unknown' }, profileId: 'one' },
  ])('reads the unknown history state %j as the picker', (state) => {
    const router = create();

    window.history.replaceState(state, '');

    expect(router.current()).toEqual(picker);
  });
});
