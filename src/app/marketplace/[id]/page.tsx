import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import ItemView from '../../../components/item-view';
import { market, MarketError, money, photoUrl, type ItemDetails } from '../../../lib/market';

type Props = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';

// The visitor's own view, such as a pending advert, loads in the browser.
const load = cache(async (id: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  try {
    return await market<ItemDetails>('listing', { p_id: id });
  } catch (error) {
    if (error instanceof MarketError) return null;
    throw error;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await load((await params).id);
  if (!item) return { title: 'Item | ChengetAi Market', robots: { index: false } };
  const title = `${item.title}, ${money(item.current_bid ?? item.price)}`;
  const description = `${item.sale_type === 'auction' ? 'Open for bids' : 'For sale'} in ${item.area}. ${item.description.slice(0, 140)}`;
  const images = item.photos[0] ? [photoUrl(item.photos[0])] : undefined;
  return { title, description, robots: { index: false }, openGraph: { title, description, images, siteName: 'ChengetAi Market' }, twitter: { card: images ? 'summary_large_image' : 'summary', title, description, images } };
}

export default async function ItemPage({ params }: Props) {
  const { id } = await params;
  return <ItemView id={id} initial={await load(id)}/>;
}
