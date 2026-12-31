'use client';

import { useLanguage } from '../lib/language';
import { money } from '../lib/market';
import { marketPhoto } from '../lib/market-categories';
import Carousel from './carousel';

// Shown only while nothing is for sale. They are ideas for sellers, not
// adverts: no seller, place or phone number, and nothing to open or buy.
const examples = [
  { title: 'Bucket of tomatoes', category: 'Fresh produce', photo: 'produce', price: 6 },
  { title: 'Road runner chicken', category: 'Poultry & livestock', photo: 'poultry', price: 8 },
  { title: 'Garden chair', category: 'Home & furniture', photo: 'chair', price: 10 },
  { title: 'Handmade dress', category: 'Clothing', photo: 'dress', price: 12 },
  { title: 'Used smartphone', category: 'Electronics', photo: 'electronics', price: 45 },
  { title: 'Plumbing repairs', category: 'Services', photo: 'services', price: 15, from: true },
] as const;

export default function ExampleItems() {
  const { t, label } = useLanguage();
  return <>
    <h2>{t('How your item could look')}</h2>
    <p className="lead">{t('These are only examples, not real items.')}</p>
    <div className="examples"><Carousel label={t('Example')} focusable>{examples.map(x => <li key={x.title}><div className="item">
      <div className="item-photo"><img src={marketPhoto(x.photo)} alt="" width={400} height={300} loading="lazy"/></div>
      <div className="item-body">
        <span className="tag gold">{t('Example')}</span>
        <h3>{t(x.title)}</h3>
        <strong>{'from' in x ? t('From {price}', { price: money(x.price) }) : money(x.price)}</strong>
        <span>{label(x.category)}</span>
      </div>
    </div></li>)}</Carousel></div>
  </>;
}
