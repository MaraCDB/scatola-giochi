import type { AppData } from './model';
import { DATA_KEY, loadAppData, readDocumentText, saveAppData } from './storage';

export type StoreProblem = 'none' | 'not-saved' | 'unreadable';

export interface AppStore {
  get(): AppData;
  update(change: (data: AppData) => AppData): void;
  subscribe(listener: () => void): () => void;
  problem(): StoreProblem;
}

/**
 * Creates the store of the app data, saved in the given storage and reloaded when another tab writes it.
 * An update applies its change to the document of the other tab, even before the browser announces it.
 * Without a usable storage it keeps working in memory.
 */
export function createStore(storage: Storage | null): AppStore {
  let knownText = readDocumentText(storage);
  const loaded = loadAppData(storage);
  let data = loaded.data;
  let isWritingBlocked = !loaded.canOverwrite;
  let hasFailedSave = storage === null || !loaded.canOverwrite;
  let hasUnreadableDocument = loaded.status === 'unreadable' && loaded.canOverwrite;
  const listeners = new Set<() => void>();

  function notify(): void {
    [...listeners].forEach((listener) => listener());
  }

  function reload(): void {
    knownText = readDocumentText(storage);
    const reloaded = loadAppData(storage);
    isWritingBlocked = reloaded.status === 'unreadable';
    if (reloaded.status !== 'unreadable') data = reloaded.data;
    else if (reloaded.canOverwrite) hasUnreadableDocument = true;
    else hasFailedSave = true;
  }

  function reloadIfWrittenElsewhere(): void {
    const text = readDocumentText(storage);
    if (text !== undefined && text !== knownText) reload();
  }

  function problem(): StoreProblem {
    if (hasFailedSave) return 'not-saved';
    return hasUnreadableDocument ? 'unreadable' : 'none';
  }

  if (storage !== null) {
    window.addEventListener('storage', (event) => {
      if (event.storageArea !== storage || (event.key !== null && event.key !== DATA_KEY)) return;
      reload();
      notify();
    });
  }

  return {
    get: () => data,
    update(change) {
      const dataBefore = data;
      const problemBefore = problem();
      reloadIfWrittenElsewhere();
      const changed = change(data);
      if (changed === data) {
        if (data !== dataBefore || problem() !== problemBefore) notify();
        return;
      }
      data = changed;
      hasFailedSave = isWritingBlocked || !saveAppData(storage, data);
      if (!hasFailedSave) knownText = readDocumentText(storage);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    problem,
  };
}
