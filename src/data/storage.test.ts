import { afterEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_VERSION, emptyAppData, type AppData } from './model';
import { loadAppData, openStorage, saveAppData } from './storage';
import { makeProfiles } from '../test/render-app';

const DATA_KEY = 'la-scatola-dei-giochi:data';
const BROKEN_KEY_PREFIX = 'la-scatola-dei-giochi:broken-';

function readBrokenCopies(): (string | null)[] {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(BROKEN_KEY_PREFIX))
    .map((key) => localStorage.getItem(key));
}

function failOn(method: 'getItem' | 'setItem'): void {
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new DOMException('denied');
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.clear();
});

describe('openStorage', () => {
  it('returns the local storage', () => {
    expect(openStorage()).toBe(localStorage);
  });

  it('returns null when access is denied', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('denied');
    });

    expect(openStorage()).toBeNull();
  });
});

describe('loadAppData', () => {
  it('returns empty without data', () => {
    expect(loadAppData(localStorage)).toEqual({ status: 'empty', data: emptyAppData(), canOverwrite: true });
  });

  it('returns the saved data', () => {
    const data: AppData = { ...emptyAppData(), settings: { muted: true, volume: 0.2 } };

    expect(saveAppData(localStorage, data)).toBe(true);
    expect(localStorage.getItem(DATA_KEY)).toBe(JSON.stringify(data));
    expect(loadAppData(localStorage)).toEqual({ status: 'ok', data, canOverwrite: true });
  });

  it('keeps every child when one saved game is broken', () => {
    const [profile] = makeProfiles('Anna');
    const broken = { ...profile, savedGames: { snakes: { size: 'huge' }, goose: null, memory: null } };
    localStorage.setItem(DATA_KEY, JSON.stringify({ ...emptyAppData(), profiles: [broken] }));

    expect(loadAppData(localStorage)).toEqual({
      status: 'ok',
      data: { ...emptyAppData(), profiles: [profile] },
      canOverwrite: true,
    });
    expect(readBrokenCopies()).toEqual([]);
  });

  it.each([
    ['broken JSON', '{"version":'],
    ['wrong content', '{"version":1}'],
    ['a newer version', `{"version":${CURRENT_VERSION + 1}}`],
    ['an empty text', ''],
  ])('keeps a copy of an unreadable document: %s', (_, text) => {
    localStorage.setItem(DATA_KEY, text);

    expect(loadAppData(localStorage)).toEqual({ status: 'unreadable', data: emptyAppData(), canOverwrite: true });
    expect(readBrokenCopies()).toEqual([text]);
  });

  it('does not copy the same unreadable document twice', () => {
    vi.useFakeTimers();
    localStorage.setItem(DATA_KEY, 'broken');
    loadAppData(localStorage);
    vi.advanceTimersByTime(1000);
    loadAppData(localStorage);

    expect(readBrokenCopies()).toEqual(['broken']);

    localStorage.setItem(DATA_KEY, 'broken again');
    loadAppData(localStorage);

    expect(readBrokenCopies().sort()).toEqual(['broken', 'broken again']);
  });

  it('forbids overwriting a document that could not be copied', () => {
    localStorage.setItem(DATA_KEY, 'broken');
    failOn('setItem');

    expect(loadAppData(localStorage)).toEqual({ status: 'unreadable', data: emptyAppData(), canOverwrite: false });
  });

  it('counts an existing identical copy as copied', () => {
    localStorage.setItem(DATA_KEY, 'broken');
    localStorage.setItem(`${BROKEN_KEY_PREFIX}1`, 'broken');
    failOn('setItem');

    expect(loadAppData(localStorage).canOverwrite).toBe(true);
  });

  it('reports unreadable when reading throws', () => {
    failOn('getItem');

    expect(loadAppData(localStorage)).toEqual({ status: 'unreadable', data: emptyAppData(), canOverwrite: false });
  });
});

describe('saveAppData', () => {
  it('returns false when the storage is full', () => {
    failOn('setItem');

    expect(saveAppData(localStorage, emptyAppData())).toBe(false);
  });

  it('works without storage', () => {
    expect(loadAppData(null)).toEqual({ status: 'empty', data: emptyAppData(), canOverwrite: true });
    expect(saveAppData(null, emptyAppData())).toBe(false);
  });
});
