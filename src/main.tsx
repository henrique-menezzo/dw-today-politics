import { createRoot } from 'react-dom/client';
import '@fontsource/libre-franklin/300.css';
import '@fontsource/libre-franklin/400.css';
import '@fontsource/libre-franklin/500.css';
import '@fontsource/libre-franklin/600.css';
import '@fontsource/libre-franklin/700.css';
import '@fontsource/libre-caslon-text/400.css';
import '@fontsource/libre-caslon-text/700.css';
import '@fontsource/libre-caslon-display/400.css';
import './styles.css';
import './punch.css';
import './sponsors.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);
