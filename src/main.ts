import '@fontsource/oswald/cyrillic-400.css'; import '@fontsource/oswald/cyrillic-500.css'; import '@fontsource/oswald/cyrillic-600.css'; import '@fontsource/oswald/cyrillic-700.css'; import '@fontsource/oswald/latin-400.css'; import '@fontsource/oswald/latin-500.css'; import '@fontsource/oswald/latin-600.css'; import '@fontsource/oswald/latin-700.css'; import '@fontsource/pt-serif/cyrillic-400.css'; import '@fontsource/pt-serif/cyrillic-700.css'; import '@fontsource/pt-serif/latin-400.css'; import '@fontsource/pt-serif/latin-700.css'; import '@fontsource/pt-mono/cyrillic-400.css'; import '@fontsource/pt-mono/latin-400.css';
import './ui/style.css';
import { App } from './app';
const test = new URLSearchParams(location.search).has('test'); const app = new App(document.getElementById('view') as HTMLCanvasElement, document.getElementById('ui')!, test);
if (test) (window as unknown as { __game: App['api'] }).__game = app.api; void app.boot();
