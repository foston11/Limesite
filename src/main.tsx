import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { detectEnvironment } from './lib/env';
import App from './App';

detectEnvironment();

if (import.meta.env.DEV) {
  // handy for tuning the score from the console
  import('./lib/stage').then((m) => Object.assign(window, { __stage: m.stage, __runtime: m.runtime }));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
