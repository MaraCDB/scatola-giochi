import '@fontsource/grandstander/latin-600.css';
import '@fontsource/grandstander/latin-800.css';
import '@fontsource/londrina-solid/latin-400.css';
import '@fontsource/londrina-solid/latin-900.css';
import '@fontsource/patrick-hand/latin-400.css';
import { render } from 'preact';
import { App } from './app/App';
import { SoundContext } from './audio/sound-context';
import { createSoundPlayer } from './audio/sound-player';
import { openStorage } from './data/storage';
import { createStore } from './data/store';
import { StoreContext } from './data/store-context';

const store = createStore(openStorage());
const soundPlayer = createSoundPlayer(() => new AudioContext());

render(
  <StoreContext.Provider value={store}>
    <SoundContext.Provider value={soundPlayer}>
      <App />
    </SoundContext.Provider>
  </StoreContext.Provider>,
  document.getElementById('app')!,
);
