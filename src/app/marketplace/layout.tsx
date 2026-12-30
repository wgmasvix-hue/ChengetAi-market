import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Plus, ShoppingBag, Store, User } from 'lucide-react';
import AlertCount from '../../components/alert-count';
import { marketplace } from '../../lib/features';

export const metadata: Metadata = {
  title: 'Marketplace | ChengetAi Market',
  description: 'Buy, sell and bid on items around Domboshava. Buyers and sellers deal with each other directly.',
};

export default function MarketplaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!marketplace) notFound();
  return <>
    <header className="top">
      <Link className="brand" href="/"><i><Store/></i><span>ChengetAi Market</span></Link>
      <nav aria-label="Main"><Link href="/">Directory</Link><Link href="/marketplace">Marketplace</Link><Link href="/marketplace/mine">My items<AlertCount/></Link></nav>
      <Link className="button primary" href="/marketplace/sell"><Plus/> Sell something</Link>
    </header>
    {children}
    <nav className="bottom" aria-label="Quick actions">
      <Link href="/"><Store/> Directory</Link>
      <Link href="/marketplace"><ShoppingBag/> Market</Link>
      <Link href="/marketplace/sell"><Plus/> Sell</Link>
      <Link href="/marketplace/mine"><User/> My items<AlertCount/></Link>
    </nav>
  </>;
}
