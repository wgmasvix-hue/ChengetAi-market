'use client';

import { placeName } from '../lib/areas';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { MapPin, MessageCircle, Phone, Share2, ShieldCheck, ShoppingBag } from 'lucide-react';
import type { LocalItem } from '../lib/items';
import { useLanguage } from '../lib/language';
import { money } from '../lib/market';
import { teamWhatsappHref, telHref, whatsappTo } from '../lib/phone';
import { siteUrl } from '../lib/site';

export default function LocalItemView({ item, open }: { item: LocalItem; open: boolean }) {
  const { t, label } = useLanguage();
  const price = item.from ? t('From {price}', { price: money(item.price) }) : money(item.price);
  const [link, setLink] = useState('');
  const url = `${siteUrl}/marketplace/${item.id}`;
  const ask = whatsappTo(item.phone, `${t('Hello, I am interested in "{item}" on ChengetAi Marketplace.', { item: item.title })}\n${url}`);
  const offer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const amount = Number(new FormData(e.currentTarget).get('amount'));
    const href = whatsappTo(item.phone, `${t('Hello, I offer {price} for "{item}" on ChengetAi Marketplace.', { price: money(amount), item: item.title })}\n${url}`)!;
    setLink(href);
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  return <main className="market">
    <div className="item-page">
      <div className="gallery" tabIndex={item.photos.length > 1 ? 0 : undefined} role="group" aria-label={t('Photos')}>{item.photos.length ? item.photos.map((x, i) => <div className="item-photo" key={x}><img src={x} alt={`${item.title}, ${i + 1}/${item.photos.length}`}/></div>) : <div className="item-photo"><ShoppingBag/></div>}</div>
      <div>
        <h1>{item.title}</h1>
        <p className="card-place"><MapPin/> {placeName(item.area)}{item.landmark && `, ${item.landmark}`}</p>
        <div className="bid-box">
          <div className="now"><div><span>{t('Price')}</span><br/><strong>{price}</strong></div>{open && item.offers && <b>{t('Open to offers')}</b>}</div>
          {open ? <>
            <div className="contact">
              {ask && <a className="button primary" href={ask} target="_blank" rel="noopener noreferrer"><MessageCircle/> WhatsApp</a>}
              <a className="button" href={telHref(item.phone)}><Phone/> {t('Call')}</a>
              <span>{item.phone}</span>
            </div>
            {item.offers && ask && <>
              <form onSubmit={offer} onChange={() => setLink('')}><label className="money">US$<input name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" max="1000000" required aria-label={t('Your offer in US dollars')}/></label><button className="button">{t('Make an offer')}</button></form>
              <p>{t('Your offer goes to the seller on WhatsApp. The seller decides.')}</p>
              {link && <p role="status">{t('Press send in WhatsApp to finish. If it did not open,')} <a href={link} target="_blank" rel="noopener noreferrer">{t('open WhatsApp here')}</a>.</p>}</>}
          </> : <><p className="bad">{t(item.sold ? 'This item has been sold.' : 'This item is no longer available.')}</p><Link className="button primary" href="/marketplace">{t('See other items')}</Link></>}
        </div>
        <p className="description">{item.description}</p>
        <div className="card-details"><dl>
          {item.condition && <div><dt>{t('Condition')}</dt><dd>{label(item.condition)}</dd></div>}
          <div><dt>{t('Type of item')}</dt><dd>{label(item.category)}</dd></div>
          <div><dt>{t('Seller')}</dt><dd>{item.seller}</dd></div>
        </dl></div>
        <div className="notice"><ShieldCheck/><span>{t('Meet in a public place and check the item before you pay. ChengetAi Market does not handle payments, delivery or refunds.')}</span></div>
        <div className="share">
          {open && <a className="button" href={`https://wa.me/?text=${encodeURIComponent(`${item.title}, ${price}:\n${url}`)}`} target="_blank" rel="noopener noreferrer"><Share2/> {t('Share on WhatsApp')}</a>}
          <a className="button" href={teamWhatsappHref(`Hello, there is a problem with this item: ${url}\n`)} target="_blank" rel="noopener noreferrer">{t('Report this item')}</a>
        </div>
      </div>
    </div>
  </main>;
}
