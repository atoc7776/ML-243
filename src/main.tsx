import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  canAutoReloadOnce,
  clearAppCachesAndReload,
  stripReloadQueryParam,
} from './utils/cacheUtils';
import './index.css';

// Clean up any temporary cache-busting query param from previous manual refresh
stripReloadQueryParam();

// Automatically recover from stale lazy/chunk load failures in installed PWAs
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  if (canAutoReloadOnce()) {
    void clearAppCachesAndReload();
  }
});

// Detect broken chunk script load after a new deployment
window.addEventListener('error', (event) => {
  const msg = String(event.message || '').toLowerCase();
  const isChunkSyntaxOrLoadError =
    msg.includes('unexpected token') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('loading chunk');
  if (isChunkSyntaxOrLoadError && canAutoReloadOnce()) {
    void clearAppCachesAndReload();
  }
});

// Register Service Worker with aggressive update checks & guarded auto-reload
if ('serviceWorker' in navigator) {
  let hasReloadedForController = false;

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      // Immediately check for updated SW on launch
      void registration.update().catch(() => {});

      // Check for updates whenever the user reopens the installed PWA
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          void registration.update().catch(() => {});
        }
      });
    },
    onRegisterError(err) {
      console.warn('[ML-243 SW] Registration failed:', err);
    },
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasReloadedForController && canAutoReloadOnce()) {
      hasReloadedForController = true;
      window.location.reload();
    }
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}
