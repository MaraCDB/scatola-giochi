import { emptyAppData, type AppData } from './model';
import { upgradeAndValidate } from './validate';

const DATA_KEY = 'la-scatola-dei-giochi:data';
const BROKEN_KEY_PREFIX = 'la-scatola-dei-giochi:broken-';

export interface LoadResult {
  status: 'empty' | 'ok' | 'unreadable';
  data: AppData;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function keepBrokenCopy(storage: Storage, text: string): void {
  try {
    const isAlreadyKept = Array.from({ length: storage.length }, (_, index) => storage.key(index)).some(
      (key) => key !== null && key.startsWith(BROKEN_KEY_PREFIX) && storage.getItem(key) === text,
    );
    if (!isAlreadyKept) storage.setItem(`${BROKEN_KEY_PREFIX}${Date.now()}`, text);
  } catch {
    return;
  }
}

/**
 * Returns the browser local storage, or `null` when the browser denies access to it.
 */
export function openStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Loads the saved data. A document that cannot be used is copied aside and reported as `unreadable`, with empty data.
 */
export function loadAppData(storage: Storage | null): LoadResult {
  if (storage === null) return { status: 'empty', data: emptyAppData() };
  let text: string | null;
  try {
    text = storage.getItem(DATA_KEY);
  } catch {
    return { status: 'unreadable', data: emptyAppData() };
  }
  if (text === null) return { status: 'empty', data: emptyAppData() };
  const result = upgradeAndValidate(parseJson(text));
  if (result.status === 'ok') return { status: 'ok', data: result.data };
  keepBrokenCopy(storage, text);
  return { status: 'unreadable', data: emptyAppData() };
}

/**
 * Saves the data and returns whether it was written.
 */
export function saveAppData(storage: Storage | null, data: AppData): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
