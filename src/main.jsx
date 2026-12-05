import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

// Links BuildIt hands out (share links, previews) point at the site root, which every static host
// serves, then hop to the real route here — so they work even where deep links would 404.
//   /?view#<payload>      → /view#<payload>
//   /?go=/preview/<id>    → /preview/<id>
if (window.location.pathname === '/' && window.location.search) {
  const q = new URLSearchParams(window.location.search);
  const go = q.get('go');
  if (q.has('view')) window.history.replaceState(null, '', `/view${window.location.hash}`);
  else if (go && /^\/(?!\/)[\w\-/]*(\?[\w=&%-]*)?$/.test(go)) window.history.replaceState(null, '', go + window.location.hash);
}

// A successful start clears the one-time "reload after update" guard
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('buildit:chunk-reload'), 3000));

// Offline support: after the first visit the builder opens and works without a connection
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
