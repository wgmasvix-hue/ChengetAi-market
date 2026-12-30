'use client';

import { useMemory, remember } from './memory';
import { shona, shonaReady } from './shona';

export type Phrase = keyof typeof shona;
type Values = Record<string, string | number>;

const fill = (text: string, values: Values) => text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));

// t('…') translates the site's own phrases; a phrase that is missing from
// lib/shona.ts fails the type check. label() is for names that come from data.
export function useLanguage() {
  const { lang } = useMemory();
  const sn = lang === 'sn';
  return {
    lang: sn ? 'sn' : 'en',
    t: (phrase: Phrase, values: Values = {}) => fill(sn ? shona[phrase] : phrase, values),
    label: (name: string) => sn && Object.hasOwn(shona, name) ? shona[name as Phrase] : name,
  };
}

// For pages built on the server.
export function T({ say }: { say: Phrase }) {
  return <>{useLanguage().t(say)}</>;
}
export function Label({ children }: { children: string }) {
  return <>{useLanguage().label(children)}</>;
}
export function More({ category }: { category: string }) {
  const { t, label } = useLanguage();
  return <>{t('More in {category}', { category: label(category) })}</>;
}

export function LanguageButton() {
  const { lang: chosen } = useMemory();
  if (!shonaReady && !chosen) return null;
  const sn = chosen === 'sn';
  return <button className="text-button language" lang={sn ? 'en' : 'sn'} onClick={() => remember.lang(sn ? 'en' : 'sn')}>{sn ? 'English' : 'Shona'}</button>;
}
