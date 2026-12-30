import type { Metadata } from 'next';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { MarketNav } from '../../components/market-nav';
import { LanguageButton } from '../../lib/language';

const title = 'ChengetAi Marketplace | Buy and sell in Harare';
const description = 'Buy and sell around Harare and Domboshava. Buyers and sellers deal with each other directly.';
export const metadata: Metadata = { title, description, openGraph: { title, description, siteName: 'ChengetAi Market' } };

export default function MarketplaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <>
    <header className="top shop">
      <Link className="brand" href="/marketplace"><i><ShoppingBag/></i><span>ChengetAi Marketplace</span></Link>
      <MarketNav place="top"/>
      <LanguageButton/>
    </header>
    {children}
    <MarketNav place="bottom"/>
  </>;
}
