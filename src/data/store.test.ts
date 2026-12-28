import { afterEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_VERSION, emptyAppData, type AppData } from './model';
import { DATA_KEY } from './storage';
import { createStore } from './store';

const BROKEN_KEY_PREFIX = 'la-scatola-dei-giochi:broken-';
const NEWER_DOCUMENT = `{"version":${CURRENT_VERSION + 1}}`;
const EXPORT_DATE = '2026-12-26T10:00:00.000Z';

const mute = (data: AppData): AppData => ({ ...data, settings: { ...data.settings, muted: true } });
const lowerVolume = (data: AppData): AppData => ({ ...data, settings: { ...data.settings, volume: 0.1 } });

function failWritesTo(keyPrefix: string) {
  const write = Storage.prototype.setItem;
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (key.startsWith(keyPrefix)) throw new DOMException('full');
    write.call(this, key, value);
  });
}

function announceWrite(key: string | null, storageArea: Storage = localStorage): void {
  window.dispatchEvent(new StorageEvent('storage', { key, storageArea }));
}

function writeFromAnotherTab(text: string): void {
  localStorage.setItem(DATA_KEY, text);
  announceWrite(DATA_KEY);
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe('createStore', () => {
  it('starts from the saved data', () => {
    localStorage.setItem(DATA_KEY, JSON.stringify(mute(emptyAppData())));

    const store = createStore(localStorage);

    expect(store.get().settings.muted).toBe(true);
    expect(store.problem()).toBe('none');
  });

  it('saves before notifying', () => {
    const store = createStore(localStorage);
    const savedWhenNotified: (string | null)[] = [];
    store.subscribe(() => savedWhenNotified.push(localStorage.getItem(DATA_KEY)));

    store.update(mute);

    expect(savedWhenNotified).toEqual([JSON.stringify(mute(emptyAppData()))]);
  });

  it('does nothing when the change returns the same data', () => {
    const store = createStore(localStorage);
    const listener = vi.fn();
    store.subscribe(listener);
    const write = vi.spyOn(Storage.prototype, 'setItem');

    store.update((data) => data);

    expect(write).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  it('keeps working and reports not-saved when saving fails', () => {
    const store = createStore(localStorage);
    const listener = vi.fn();
    store.subscribe(listener);
    const write = failWritesTo(DATA_KEY);

    store.update(mute);

    expect(store.get().settings.muted).toBe(true);
    expect(store.problem()).toBe('not-saved');
    expect(listener).toHaveBeenCalledTimes(1);

    write.mockRestore();
    store.update(lowerVolume);

    expect(store.problem()).toBe('none');
  });

  it('works in memory without storage', () => {
    const store = createStore(null);

    expect(store.problem()).toBe('not-saved');
    store.update(mute);

    expect(store.get().settings.muted).toBe(true);
    expect(store.problem()).toBe('not-saved');
  });

  it('keeps reporting an unreadable document, unless a save fails', () => {
    localStorage.setItem(DATA_KEY, 'broken');
    const store = createStore(localStorage);

    expect(store.problem()).toBe('unreadable');
    store.update(mute);
    expect(store.problem()).toBe('unreadable');

    const write = failWritesTo(DATA_KEY);
    store.update(lowerVolume);
    expect(store.problem()).toBe('not-saved');

    write.mockRestore();
    store.update(mute);
    expect(store.problem()).toBe('unreadable');
  });

  it('never writes over a document that could not be copied', () => {
    localStorage.setItem(DATA_KEY, 'broken');
    const write = failWritesTo(BROKEN_KEY_PREFIX);
    const store = createStore(localStorage);
    write.mockRestore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.update(mute);

    expect(localStorage.getItem(DATA_KEY)).toBe('broken');
    expect(store.get().settings.muted).toBe(true);
    expect(store.problem()).toBe('not-saved');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('never writes when the saved document could not be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied');
    });
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const store = createStore(localStorage);

    store.update(mute);

    expect(write).not.toHaveBeenCalled();
    expect(store.problem()).toBe('not-saved');
  });
});

describe('writes from another tab', () => {
  it('reloads when another tab writes', () => {
    const store = createStore(localStorage);
    const listener = vi.fn();
    store.subscribe(listener);

    writeFromAnotherTab(JSON.stringify(mute(emptyAppData())));

    expect(store.get().settings.muted).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reloads when the storage is cleared', () => {
    const store = createStore(localStorage);
    store.update(mute);

    localStorage.clear();
    announceWrite(null);

    expect(store.get()).toEqual(emptyAppData());
  });

  it('ignores other keys and other storages', () => {
    const store = createStore(localStorage);
    const listener = vi.fn();
    store.subscribe(listener);
    localStorage.setItem(DATA_KEY, JSON.stringify(mute(emptyAppData())));

    announceWrite('another-project:data');
    announceWrite(null, sessionStorage);

    expect(listener).not.toHaveBeenCalled();
    expect(store.get()).toEqual(emptyAppData());
  });

  it('keeps its data and does not overwrite a document it cannot use', () => {
    const store = createStore(localStorage);
    store.update(mute);
    const listener = vi.fn();
    store.subscribe(listener);

    writeFromAnotherTab(NEWER_DOCUMENT);

    expect(store.get().settings.muted).toBe(true);
    expect(store.problem()).toBe('unreadable');
    expect(listener).toHaveBeenCalledTimes(1);

    store.update(lowerVolume);

    expect(localStorage.getItem(DATA_KEY)).toBe(NEWER_DOCUMENT);
    expect(store.get().settings.volume).toBe(0.1);
    expect(store.problem()).toBe('not-saved');
  });

  it('saves again after another tab writes a usable document', () => {
    const store = createStore(localStorage);
    writeFromAnotherTab(NEWER_DOCUMENT);
    writeFromAnotherTab(JSON.stringify(emptyAppData()));

    store.update(mute);

    expect(localStorage.getItem(DATA_KEY)).toBe(JSON.stringify(mute(emptyAppData())));
    expect(store.problem()).toBe('unreadable');
  });
});

describe('writes of another tab found by an update', () => {
  it('keeps a change made by another tab', () => {
    const store = createStore(localStorage);
    store.update(lowerVolume);
    localStorage.setItem(DATA_KEY, JSON.stringify(mute(emptyAppData())));

    store.update((data) => ({ ...data, lastExportAt: EXPORT_DATE }));

    const expected = { ...mute(emptyAppData()), lastExportAt: EXPORT_DATE };
    expect(store.get()).toEqual(expected);
    expect(localStorage.getItem(DATA_KEY)).toBe(JSON.stringify(expected));
  });

  it('notifies it even when the update changes nothing, without writing', () => {
    const store = createStore(localStorage);
    const listener = vi.fn();
    store.subscribe(listener);
    localStorage.setItem(DATA_KEY, JSON.stringify(mute(emptyAppData())));
    const write = vi.spyOn(Storage.prototype, 'setItem');

    store.update((data) => data);

    expect(store.get().settings.muted).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(write).not.toHaveBeenCalled();
  });

  it('does not write over a document it cannot use', () => {
    const store = createStore(localStorage);
    const listener = vi.fn();
    store.subscribe(listener);
    localStorage.setItem(DATA_KEY, NEWER_DOCUMENT);

    store.update((data) => data);
    expect(store.problem()).toBe('unreadable');
    expect(listener).toHaveBeenCalledTimes(1);

    store.update(mute);
    expect(localStorage.getItem(DATA_KEY)).toBe(NEWER_DOCUMENT);
    expect(store.problem()).toBe('not-saved');
  });

  it('keeps the unsaved data after a failed save', () => {
    const store = createStore(localStorage);
    const write = failWritesTo(DATA_KEY);

    store.update(mute);
    store.update(lowerVolume);

    expect(store.get()).toEqual(lowerVolume(mute(emptyAppData())));

    write.mockRestore();
    store.update((data) => ({ ...data, lastExportAt: EXPORT_DATE }));

    expect(localStorage.getItem(DATA_KEY)).toBe(
      JSON.stringify({ ...lowerVolume(mute(emptyAppData())), lastExportAt: EXPORT_DATE }),
    );
    expect(store.problem()).toBe('none');
  });

  it('does not throw when the storage cannot be read during an update', () => {
    const store = createStore(localStorage);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied');
    });

    expect(() => store.update(mute)).not.toThrow();
    expect(store.get().settings.muted).toBe(true);
    expect(store.problem()).toBe('none');
  });
});

describe('subscribe', () => {
  it('notifies every listener when one unsubscribes while being notified', () => {
    const store = createStore(localStorage);
    const first = vi.fn(() => stopFirst());
    const second = vi.fn();
    const stopFirst = store.subscribe(first);
    store.subscribe(second);

    store.update(mute);
    store.update(lowerVolume);

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
  });
});
