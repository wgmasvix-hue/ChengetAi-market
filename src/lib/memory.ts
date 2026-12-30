import { useSyncExternalStore } from 'react';

// Remembered in this browser only. Nothing here is sent to a server.
export type Memory = {
  saved: string[];    // business names, newest first
  recent: string[];   // businesses called or messaged, newest first
  searches: string[]; // newest first
  area: string;       // last area filter, '' for all
  name: string;       // reused in the WhatsApp forms
  lang: '' | 'en' | 'sn'; // '' until the visitor chooses
};

const KEY = 'chengetai-market:v1';
const EMPTY: Memory = { saved: [], recent: [], searches: [], area: '', name: '', lang: '' };
const listeners = new Set<() => void>();
let cache = EMPTY;
let loaded = false;

const list = (value: unknown) => Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
const text = (value: unknown) => typeof value === 'string' ? value : '';

function read(): Memory {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') ?? {};
    return { saved: list(raw.saved), recent: list(raw.recent), searches: list(raw.searches), area: text(raw.area), name: text(raw.name), lang: raw.lang === 'sn' || raw.lang === 'en' ? raw.lang : '' };
  } catch {
    return cache; // Storage is blocked or damaged: keep working for this visit.
  }
}

function snapshot() {
  if (!loaded) { cache = read(); loaded = true; }
  return cache;
}

function publish(next: Memory) {
  cache = next;
  listeners.forEach(notify => notify());
}

function update(change: (memory: Memory) => Partial<Memory>) {
  // Read again first, so another open tab's changes are not overwritten.
  const current = read();
  const next = { ...current, ...change(current) };
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* kept for this visit */ }
  publish(next);
}

function onStorage(event: StorageEvent) {
  if (event.key === KEY || event.key === null) publish(event.newValue === null ? EMPTY : read());
}

function subscribe(notify: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', onStorage);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}

export const useMemory = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY);

const toFront = (items: string[], item: string, limit: number) => [item, ...items.filter(x => x.toLowerCase() !== item.toLowerCase())].slice(0, limit);

export const remember = {
  toggleSaved: (business: string) => update(m => ({ saved: m.saved.includes(business) ? m.saved.filter(x => x !== business) : [business, ...m.saved] })),
  contacted: (business: string) => update(m => ({ recent: toFront(m.recent, business, 10) })),
  searched: (query: string) => { if (query.trim().length > 1) update(m => ({ searches: toFront(m.searches, query.trim(), 8) })); },
  area: (area: string) => update(() => ({ area })),
  name: (name: string) => update(() => ({ name })),
  lang: (lang: 'en' | 'sn') => update(() => ({ lang })),
  forgetAll: () => {
    try { window.localStorage.removeItem(KEY); } catch { /* nothing stored */ }
    publish(EMPTY);
  },
};
