const RELOAD_GUARD_KEY = 'ml243_sw_reload_ts';

export async function clearAppCachesAndReload(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch {
    // Ignore SW unregister errors
  }

  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Ignore Cache API errors
  }

  try {
    sessionStorage.removeItem(RELOAD_GUARD_KEY);
  } catch {
    // Ignore storage errors
  }

  // Append cache-busting param to ensure mobile WebView/Safari fetches fresh index.html
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(Date.now()));
  window.location.replace(url.toString());
}

export function canAutoReloadOnce(): boolean {
  try {
    const raw = sessionStorage.getItem(RELOAD_GUARD_KEY);
    const last = raw ? Number(raw) : 0;
    const now = Date.now();
    // Prevent reload loops within 15 seconds
    if (last && now - last < 15000) {
      return false;
    }
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}

export function stripReloadQueryParam(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('v')) {
      params.delete('v');
      const qs = params.toString();
      const next = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState({}, '', next);
    }
  } catch {
    // Ignore history API errors
  }
}
