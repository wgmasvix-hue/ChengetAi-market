'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

function subscribe(notify: () => void) {
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
  return () => { window.removeEventListener('online', notify); window.removeEventListener('offline', notify); };
}

// Turns on offline use, and says when the page may be out of date.
export default function AppSetup() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    // Waits for the page to finish, so it never slows the first visit.
    const start = () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); };
    if (document.readyState === 'complete') { start(); return; }
    window.addEventListener('load', start);
    return () => window.removeEventListener('load', start);
  }, []);
  return online ? null : <p className="offline" role="status"><WifiOff/> No internet. Showing saved details; calls still work.</p>;
}
