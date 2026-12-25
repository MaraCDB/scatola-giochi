import { createContext } from 'preact';
import { useContext, useLayoutEffect, useState } from 'preact/hooks';
import type { AppData } from './model';
import type { AppStore } from './store';

export const StoreContext = createContext<AppStore | null>(null);

/**
 * Returns the store given by the nearest `StoreContext` provider.
 */
export function useStore(): AppStore {
  const store = useContext(StoreContext);
  if (store === null) throw new Error('useStore needs a StoreContext provider above the component');
  return store;
}

/**
 * Returns the current app data and renders the component again at every store notification.
 */
export function useAppData(): AppData {
  const store = useStore();
  const data = store.get();
  const [, setRevision] = useState(0);

  useLayoutEffect(() => {
    const renderAgain = () => setRevision((revision) => revision + 1);
    const unsubscribe = store.subscribe(renderAgain);
    if (store.get() !== data) renderAgain();
    return unsubscribe;
  }, [store]);

  return data;
}
