'use client';

import { useLanguage } from '../lib/language';
import { money } from '../lib/market';
import CategoryIcon from './category-icon';

// Shown only while nothing is for sale. They are ideas for sellers, not
// adverts: no seller, place or phone number, and nothing to open or buy.
const examples = [
  { title: 'Bucket of tomatoes', category: 'Fresh produce', price: 6 },
  { title: 'Road runner chicken', category: 'Poultry & livestock', price: 8 },
  { title: '4 plastic garden chairs', category: 'Home & furniture', price: 20 },
  { title: 'School uniform, size 32', category: 'Clothing', price: 12 },
  { title: 'Used smartphone', category: 'Electronics', price: 45 },
  { title: 'Plumbing repairs', category: 'Services', price: 15, from: true },
] as const;

export default function ExampleItems() {
  const { t, label } = useLanguage();
  return <>
    <h2>{t('What you could sell')}</h2>
    <p className="lead">{t('These are only examples, not real items. They show how yours could look.')}</p>
    <ul className="items examples">{examples.map(x => <li key={x.title} className="item">
      <div className="item-photo"><CategoryIcon category={x.category}/></div>
      <div className="item-body">
        <span className="tag gold">{t('Example')}</span>
        <h3>{t(x.title)}</h3>
        <strong>{'from' in x ? t('From {price}', { price: money(x.price) }) : money(x.price)}</strong>
        <span>{label(x.category)}</span>
      </div>
    </li>)}</ul>
  </>;
}
