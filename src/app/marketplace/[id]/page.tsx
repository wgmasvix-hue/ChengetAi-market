import { placeName } from '../../../lib/areas';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import ItemView from '../../../components/item-view';
import LocalItemView from '../../../components/local-item';
import { onlineSubmissions } from '../../../lib/features';
import { isOpen, localItems, type LocalItem } from '../../../lib/items';
import { siteUrl } from '../../../lib/site';
import { market, MarketError, money, photoUrl, serviceCategories, type ItemDetails } from '../../../lib/market';

type Props = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';

// The visitor's own view, such as a pending advert, loads in the browser.
const load = cache(async (id: string) => {
  if (!onlineSubmissions || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  try {
    return await market<ItemDetails>('listing', { p_id: id });
  } catch (error) {
    if (error instanceof MarketError) return null;
    throw error;
  }
});

// Items from lib/items.ts keep their address after Supabase is configured.
const findLocal = (id: string) => localItems.find(x => x.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const local = findLocal(id);
  const item = local ? { ...local, sale_type: 'fixed', current_bid: null } : await load(id);
  if (!item) return { title: 'Item | ChengetAi Market', robots: { index: false } };
  const title = `${item.title}, ${local?.from ? 'from ' : ''}${money(item.current_bid ?? item.price)}`;
  const description = `${item.sale_type === 'auction' ? 'Open for bids' : 'For sale'} in ${placeName(item.area)}. ${item.description.slice(0, 140)}`;
  const images = item.photos[0] ? [photoUrl(item.photos[0])] : undefined;
  // Search engines may list an item only while it can be bought.
  const url = `${siteUrl}/marketplace/${id}`;
  return { title, description, alternates: { canonical: url }, robots: { index: Boolean(local && isOpen(local)) }, openGraph: { title, description, images, siteName: 'ChengetAi Market' }, twitter: { card: images ? 'summary_large_image' : 'summary', title, description, images } };
}

// Lets search engines show the price and photo. No phone number is included.
const forSearch = (x: LocalItem) => JSON.stringify({
  '@context': 'https://schema.org', '@type': serviceCategories.includes(x.category) ? 'Service' : 'Product', name: x.title, description: x.description, image: x.photos.map(p => siteUrl + p), category: x.category,
  offers: { '@type': x.from ? 'AggregateOffer' : 'Offer', [x.from ? 'lowPrice' : 'price']: x.price, priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: `${siteUrl}/marketplace/${x.id}` },
}).replace(/</g, '\\u003c');

export default async function ItemPage({ params }: Props) {
  const { id } = await params;
  const local = findLocal(id);
  if (local) return <>{isOpen(local) && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: forSearch(local) }}/>}<LocalItemView item={local} open={isOpen(local)}/></>;
  return <ItemView id={id} initial={await load(id)}/>;
}
