'use client';

import { placeName } from '../lib/areas';
import { ReactNode } from 'react';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useLanguage } from '../lib/language';
import { money, photoUrl, timeLeft, type Item } from '../lib/market';

export default function ItemCard({ item, tag }: { item: Item; tag?: ReactNode }) {
  const { t } = useLanguage();
  const bidding = item.sale_type === 'auction';
  return <li><Link className="item" href={`/marketplace/${item.id}`} prefetch={false}>
    <div className="item-photo">{item.photos[0] ? <img src={photoUrl(item.photos[0], true)} alt="" loading="lazy"/> : <ShoppingBag/>}</div>
    <div className="item-body">
      {tag ?? (bidding && <span className="tag gold">Bidding</span>)}
      {item.offers && <span className="tag">{t('Open to offers')}</span>}
      <h3>{item.title}</h3>
      <strong>{item.from ? t('From {price}', { price: money(item.price) }) : money(item.current_bid ?? item.price)}</strong>
      {bidding && <span>{item.bid_count === 0 ? 'No bids yet' : `${item.bid_count} ${item.bid_count === 1 ? 'bid' : 'bids'}`}{item.open && ` · ${timeLeft(item.seconds_left ?? 0)} left`}</span>}
      <span>{placeName(item.area)}</span>
    </div>
  </Link></li>;
}
