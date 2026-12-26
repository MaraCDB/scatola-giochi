import { emptyAppData, type AppData } from './model';
import { upgradeAndValidate } from './validate';

export const DATA_KEY = 'la-scatola-dei-giochi:data';
const BROKEN_KEY_PREFIX = 'la-scatola-dei-giochi:broken-';

export interface LoadResult {
  status: 'empty' | 'ok' | 'unreadable';
  data: AppData;
  canOverwrite: boolean;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function keepBrokenCopy(storage: Storage, text: string): boolean {
  try {
    const isAlreadyKept = Array.from({ length: storage.length }, (_, index) => storage.key(index)).some(
      (key) => key !== null && key.startsWith(BROKEN_KEY_PREFIX) && storage.getItem(key) === text,
    );
    if (!isAlreadyKept) storage.setItem(`${BROKEN_KEY_PREFIX}${Date.now()}`, text);
    return true;
  } catch {
    return false;
  }
}

function startEmpty(status: 'empty' | 'unreadable', canOverwrite: boolean): LoadResult {
  return { status, data: emptyAppData(), canOverwrite };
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
 * Returns the saved document as text, `null` when there is none, or `undefined` when the storage cannot be read.
 */
export function readDocumentText(storage: Storage | null): string | null | undefined {
  try {
    return storage?.getItem(DATA_KEY);
  } catch {
    return undefined;
  }
}

/**
 * Loads the saved data. A document that cannot be used is copied aside and reported as `unreadable`, with empty data.
 * A saved game that cannot be used is dropped, so that it does not hide the rest of the document.
 * `canOverwrite` is false when the saved document could not be read or copied, so writing over it would lose it.
 */
export function loadAppData(storage: Storage | null): LoadResult {
  if (storage === null) return startEmpty('empty', true);
  const text = readDocumentText(storage);
  if (text === undefined) return startEmpty('unreadable', false);
  if (text === null) return startEmpty('empty', true);
  const result = upgradeAndValidate(parseJson(text), { canDropBrokenGames: true });
  if (result.status === 'ok') return { status: 'ok', data: result.data, canOverwrite: true };
  return startEmpty('unreadable', keepBrokenCopy(storage, text));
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
