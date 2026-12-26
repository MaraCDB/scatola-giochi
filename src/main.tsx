import '@fontsource/grandstander/latin-600.css';
import '@fontsource/grandstander/latin-800.css';
import '@fontsource/londrina-solid/latin-400.css';
import '@fontsource/londrina-solid/latin-900.css';
import '@fontsource/patrick-hand/latin-400.css';
import { render } from 'preact';
import { App } from './app/App';
import { openStorage } from './data/storage';
import { createStore } from './data/store';
import { StoreContext } from './data/store-context';

const store = createStore(openStorage());

render(
  <StoreContext.Provider value={store}>
    <App />
  </StoreContext.Provider>,
  document.getElementById('app')!,
);
