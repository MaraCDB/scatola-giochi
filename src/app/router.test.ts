import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRouter, sheetAddress } from './router';

const picker = { screen: { name: 'picker' }, profileId: null };
const recipe = { screen: { name: 'sheet', id: 'recipe-1' }, profileId: null };

function create() {
  return createRouter(window.history, window);
}

function changeAddress(hash: string) {
  const changed = new Promise((resolve) => window.addEventListener('hashchange', resolve, { once: true }));
  window.location.hash = hash;
  return changed;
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
    router.go({ name: 'backpack' });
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
    { screen: { name: 'sheet', id: '__proto__' }, profileId: 'one' },
    { screen: { name: 'sheet', id: 'constructor' }, profileId: 'one' },
  ])('reads the unknown history state %j as the picker', (state) => {
    const router = create();

    window.history.replaceState(state, '');

    expect(router.current()).toEqual(picker);
  });

  it('opens a sheet from the direct address', () => {
    window.history.replaceState({ screen: { name: 'box' }, profileId: 'one' }, '', '/#foglio=recipe-1');

    expect(sheetAddress('recipe-1')).toBe('#foglio=recipe-1');
    expect(create().current()).toEqual(recipe);
    expect(window.location.hash).toBe('#foglio=recipe-1');
  });

  it.each([
    '#foglio=',
    '#foglio=recipe-3',
    '#foglio=recipe-1x',
    '#foglio=recipe%2D1',
    '#foglio=%E0%A4%A',
    '#foglio=__proto__',
    '#recipe-1',
  ])('ignores an unknown sheet address: %s', (hash) => {
    window.history.replaceState(null, '', `/?stars=3${hash}`);

    expect(create().current()).toEqual(picker);
    expect(window.location.href).toBe(`${window.location.origin}/?stars=3`);
  });

  it('follows an address changed while open', async () => {
    const router = create();
    const seen: unknown[] = [];
    router.go({ name: 'play', game: 'snakes' }, { profileId: 'one' });
    const unsubscribe = router.subscribe(() => seen.push(router.current()));

    await changeAddress('#foglio=recipe-1');
    expect(seen.at(-1)).toEqual(recipe);

    await changeAddress('#foglio=unknown');
    expect(seen.at(-1)).toEqual(picker);
    expect(window.location.hash).toBe('');
    unsubscribe();
  });

  it('cleans the address when leaving', () => {
    window.history.replaceState(null, '', '/?stars=3#foglio=recipe-1');
    const router = create();

    router.go({ name: 'picker' }, { replace: true });

    expect(router.current()).toEqual(picker);
    expect(window.location.href).toBe(`${window.location.origin}/?stars=3`);
  });

  it('never writes the address of a sheet opened from the drawer', () => {
    const router = create();

    router.go({ name: 'sheet', id: 'recipe-1' }, { profileId: 'one' });

    expect(router.current()).toEqual({ ...recipe, profileId: 'one' });
    expect(window.location.hash).toBe('');
  });

  it('reads the same address once when both events arrive', () => {
    const router = create();
    const unsubscribe = router.subscribe(vi.fn());
    window.history.pushState(null, '', '/#foglio=recipe-1');
    const replace = vi.spyOn(window.history, 'replaceState');

    window.dispatchEvent(new PopStateEvent('popstate'));
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    expect(replace).toHaveBeenCalledTimes(1);
    expect(router.current()).toEqual(recipe);
    replace.mockRestore();
    unsubscribe();
  });
});
