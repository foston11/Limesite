import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { detectEnvironment } from './lib/env';
import App from './App';

detectEnvironment();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
