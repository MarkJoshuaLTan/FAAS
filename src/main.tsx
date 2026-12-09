import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/editor.css';
import './styles/editor-ui.css';

// Register offline Service Worker when served over HTTP(S) in a web browser
// (skip inside the packaged Electron desktop app).
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.protocol === 'http:') &&
  !(window as Window & { __FAAS_DESKTOP__?: { isDesktop?: boolean } }).__FAAS_DESKTOP__?.isDesktop
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Non-fatal if SW registration is blocked by browser policy.
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
