'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus, ShoppingBag, Store, User } from 'lucide-react';
import { onlineSubmissions } from '../lib/features';
import { useLanguage } from '../lib/language';
import AlertCount from './alert-count';

export function MarketNav({ place }: { place: 'top' | 'bottom' }) {
  const { t } = useLanguage();
  const path = usePathname();
  const links = [
    { href: '/marketplace', icon: <ShoppingBag/>, text: t('Marketplace') },
    { href: '/marketplace/sell', icon: <Plus/>, text: t('Sell') },
    ...(onlineSubmissions ? [{ href: '/marketplace/mine', icon: <User/>, text: 'My items' }] : []),
    { href: '/', icon: <Store/>, text: t('Directory') },
  ];
  return <nav className={place === 'bottom' ? 'bottom' : undefined} aria-label={place === 'bottom' ? 'Quick actions' : 'Main'}>
    {links.map(x => <Link key={x.href} href={x.href} aria-current={path === x.href ? 'page' : undefined}>{place === 'bottom' && x.icon} {x.text}{x.href.endsWith('mine') && <AlertCount/>}</Link>)}
  </nav>;
}
