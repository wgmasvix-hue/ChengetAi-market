'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, X } from 'lucide-react';
import { inPlace, placeName } from '../lib/areas';
import { onlineSubmissions } from '../lib/features';
import { useLanguage } from '../lib/language';
import { errorText, market, marketCategories, type Item } from '../lib/market';
import type { Ad } from '../lib/ads';
import { advertiseHref } from '../lib/phone';
import AdSlot from './ad-slot';
import AreaOptions from './area-options';
import CategoryIcon from './category-icon';
import ExampleItems from './example-items';
import ItemCard from './item-card';
import RequestForm from './request-form';

const PAGE = 24;
const start = { query: '', category: '', area: '', sale: '', sort: 'new' };
type Filters = typeof start;
let last = start; // kept while the site stays open, so Back from an item returns to the same list

const browse = (f: Filters, offset = 0) => market<Item[]>('browse', { p_query: f.query, p_category: f.category, p_area: f.area, p_sale: f.sale, p_sort: f.sort, p_offset: offset });

// `local` is newest last, the order in which items are added to lib/items.ts.
function browseLocal(local: Item[], f: Filters) {
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = local.toReversed().filter(x => (!f.category || x.category === f.category) && inPlace(x.area, f.area) && (!f.sale || Boolean(x.offers))
    && words.every(w => `${x.title} ${x.category} ${placeName(x.area)} ${x.landmark ?? ''}`.toLowerCase().includes(w)));
  return f.sort === 'low' ? found.sort((a, b) => a.price - b.price) : found;
}

export default function MarketFront({ local, ad }: { local: Item[]; ad: Ad | null }) {
  const { t, label } = useLanguage();
  const [filters, setFilters] = useState(last);
  const [offset, setOffset] = useState(0);
  const [online, setOnline] = useState<Item[] | null>(null);
  const [ending, setEnding] = useState<Item[]>([]);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [asking, setAsking] = useState(false);
  useEffect(() => { last = filters; }, [filters]);
  const set = (change: Partial<Filters>) => { setFilters({ ...filters, ...change }); setOffset(0); };

  useEffect(() => {
    if (!onlineSubmissions) return;
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const page = await browse(filters, offset);
        if (stale) return;
        setError('');
        setMore(page.length > PAGE);
        setOnline(shown => {
          const before = offset ? shown ?? [] : [];
          return [...before, ...page.slice(0, PAGE).filter(x => !before.some(y => y.id === x.id))];
        });
      } catch (e) { if (!stale) setError(errorText(e)); }
    }, 250);
    return () => { stale = true; clearTimeout(timer); };
  }, [filters, offset, attempt]);

  // An extra row, so the page works without it.
  useEffect(() => { if (onlineSubmissions) browse({ ...start, sale: 'auction', sort: 'ending' }).then(x => setEnding(x.slice(0, 4)), () => {}); }, []);

  const items = onlineSubmissions ? online : browseLocal(local, filters);
  const filtered = Boolean(filters.query || filters.category || filters.area || filters.sale);
  const empty = !onlineSubmissions && local.length === 0;
  const steps = onlineSubmissions
    ? [['Post it', 'Add photos and a price, or let people bid. We check it first.'], ['Buyers contact you', 'They ask for your number, or place bids until the time ends.'], ['Meet and pay', 'Meet in a public place. The buyer checks the item and pays you directly.']] as const
    : [['Send it on WhatsApp', 'Fill in a short form and send your photos. We check it and post it here.'], ['Buyers contact you', 'They call, WhatsApp or make you an offer.'], ['Meet and pay', 'Meet in a public place. The buyer checks the item and pays you directly.']] as const;

  return <>
    <main>
    <section className="band shop-hero">
      <h1>{t('Buy and sell around Harare')}</h1>
      <p>{t('From chickens to chairs. Deal directly with people near you, with no fees.')}</p>
      {!empty && <form className="search" role="search" onSubmit={e => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <Search/><input type="search" enterKeyHint="search" aria-label={t('Search items')} maxLength={100} value={filters.query} onChange={e => set({ query: e.target.value })} placeholder={t('Maize, chairs, phone…')}/>
      </form>}
      <div className="share">
        <Link className="button primary" href="/marketplace/sell"><Plus/> {t('Sell something')}</Link>
        <button className="button" onClick={() => setAsking(true)}>{t('Ask for something')}</button>
      </div>
    </section>

    <AdSlot ad={ad}/>
    <div className="market">
      {empty ? <><div className="empty"><b>{t('No items yet')}</b><p>{t('We are just starting. Be the first to sell something.')}</p></div><ExampleItems/></> : <>
        <div className="chips scroll" role="group" aria-label={t('Type of item')}>
          {marketCategories.map(x => <button key={x} aria-pressed={filters.category === x} onClick={() => set({ category: filters.category === x ? '' : x })}><CategoryIcon category={x}/> {label(x)}</button>)}
        </div>
        <div className="toolbar">
          <select aria-label={t('How it is sold')} value={filters.sale} onChange={e => set({ sale: e.target.value })}><option value="">{t('All prices')}</option>
            {onlineSubmissions ? <><option value="auction">Open for bids</option><option value="fixed">{t('Fixed price')}</option></> : <option value="offers">{t('Open to offers')}</option>}</select>
          <select aria-label={t('Area')} value={filters.area} onChange={e => set({ area: e.target.value })}><option value="">{t('All areas')}</option><AreaOptions used={onlineSubmissions ? undefined : local.map(x => x.area)}/></select>
          <select aria-label={t('Sort')} value={filters.sort} onChange={e => set({ sort: e.target.value })}><option value="new">{t('Newest')}</option>{onlineSubmissions && <option value="ending">Ending soon</option>}<option value="low">{t('Lowest price')}</option></select>
          {filtered && <button className="text-button" onClick={() => set(start)}><X/> {t('Clear')}</button>}
        </div>
        {!filtered && filters.sort === 'new' && ending.length > 0 && (items?.length ?? 0) > 6 && <><h2>Bidding ends soon</h2><ul className="items">{ending.map(x => <ItemCard key={x.id} item={x}/>)}</ul></>}
        <h2>{t(filtered ? 'Items found' : 'All items')}</h2>
        {error ? <div className="empty"><b role="alert">{error}</b><button className="button" onClick={() => setAttempt(attempt + 1)}>Try again</button></div>
          : !items ? <p className="lead" role="status">Loading…</p>
          : items.length ? <ul className="items">{items.map(x => <ItemCard key={x.id} item={x}/>)}</ul>
          : <div className="empty"><b>{t(filtered ? 'Nothing matches yet' : 'No items yet')}</b><p>{t(filtered ? 'Try another word or clear the filters.' : 'We are just starting. Be the first to sell something.')}</p>
            {filtered ? <button className="button primary" onClick={() => setAsking(true)}>{t('Ask for something')}</button> : <Link className="button primary" href="/marketplace/sell">{t('Sell something')}</Link>}</div>}
        {more && !error && <button className="button wide" onClick={() => setOffset(offset + PAGE)}>Show more</button>}
      </>}

      <h2>{t('How selling works')}</h2>
      <ol className="steps">{steps.map(([title, text]) => <li key={title}><b>{t(title)}</b><span>{t(text)}</span></li>)}</ol>
      <h2>{t('Stay safe')}</h2>
      <ul className="safety">{(['Never send money before you have seen the item.', 'Meet in a busy public place, in daylight.', 'Never share a code that was sent to your phone.', 'We never handle money or delivery, and we never ask you to pay us.'] as const).map(x => <li key={x}>{t(x)}</li>)}</ul>
    </div>
    </main>
    <footer className="band"><b>ChengetAi Marketplace</b><a href={advertiseHref} target="_blank" rel="noopener noreferrer">{t('Advertise with us')}</a><Link href="/">{t('Find a local business')}</Link></footer>
    {asking && <RequestForm item={filters.query} area={filters.area} onClose={() => setAsking(false)}/>}
  </>;
}
