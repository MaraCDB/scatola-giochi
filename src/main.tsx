import '@fontsource/grandstander/latin-600.css';
import '@fontsource/grandstander/latin-800.css';
import '@fontsource/londrina-solid/latin-400.css';
import '@fontsource/londrina-solid/latin-900.css';
import '@fontsource/patrick-hand/latin-400.css';
import { render } from 'preact';
import { App } from './app/App';

render(<App />, document.getElementById('app')!);
