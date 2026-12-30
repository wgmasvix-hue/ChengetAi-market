'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { market, sessionUserId, subscribeSession } from '../lib/market';

// A number beside My items when someone is outbid, wins, or has work to do.
export default function AlertCount() {
  const userId = useSyncExternalStore(subscribeSession, sessionUserId, () => null);
  const path = usePathname();
  const [count, setCount] = useState(0);
  useEffect(() => {
    let stale = false;
    const load = () => { if (!document.hidden) market<number>('alerts').then(n => { if (!stale) setCount(n); }, () => {}); };
    if (!userId) { setCount(0); return; }
    load();
    const timer = setInterval(load, 60_000);
    document.addEventListener('visibilitychange', load);
    return () => { stale = true; clearInterval(timer); document.removeEventListener('visibilitychange', load); };
  }, [userId, path]);
  return count > 0 ? <span className="badge" aria-label={`${count} need your attention`}>{count > 99 ? '99+' : count}</span> : null;
}
