'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import ItemCard from '../../components/item-card';
import { areas } from '../../lib/businesses';
import { errorText, market, marketCategories, type Item } from '../../lib/market';

const PAGE = 24;
const start = { query: '', category: '', area: '', sale: '', sort: 'new' };

export default function MarketplacePage() {
  const [filters, setFilters] = useState(start);
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<Item[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const set = (change: Partial<typeof start>) => { setFilters({ ...filters, ...change }); setOffset(0); };

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(async () => {
      try {
        const page = await market<Item[]>('browse', { p_query: filters.query, p_category: filters.category, p_area: filters.area, p_sale: filters.sale, p_sort: filters.sort, p_offset: offset });
        if (stale) return;
        setError('');
        setMore(page.length > PAGE);
        setItems(shown => {
          const before = offset ? shown ?? [] : [];
          return [...before, ...page.slice(0, PAGE).filter(x => !before.some(y => y.id === x.id))];
        });
      } catch (e) { if (!stale) setError(errorText(e)); }
    }, 250);
    return () => { stale = true; clearTimeout(timer); };
  }, [filters, offset, attempt]);

  const filtered = filters.query || filters.category || filters.area || filters.sale;
  return <main className="market">
    <h1>Buy, sell and bid locally</h1>
    <form className="search" role="search" onSubmit={e => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
      <Search/><input type="search" enterKeyHint="search" aria-label="Search items" maxLength={100} value={filters.query} onChange={e => set({ query: e.target.value })} placeholder="Maize, chairs, phone…"/>
    </form>
    <p className="lead">You deal with each other directly. We never handle money or delivery.</p>
    <div className="chips" role="group" aria-label="Type">
      {[['', 'Everything'], ['auction', 'Open for bids'], ['fixed', 'Fixed price']].map(([value, label]) => <button key={value} aria-pressed={filters.sale === value} onClick={() => set({ sale: value })}>{label}</button>)}
    </div>
    <div className="toolbar">
      <select aria-label="Category" value={filters.category} onChange={e => set({ category: e.target.value })}><option value="">All categories</option>{marketCategories.map(x => <option key={x}>{x}</option>)}</select>
      <select aria-label="Area" value={filters.area} onChange={e => set({ area: e.target.value })}><option value="">All areas</option>{areas.map(x => <option key={x}>{x}</option>)}</select>
      <select aria-label="Sort" value={filters.sort} onChange={e => set({ sort: e.target.value })}><option value="new">Newest</option><option value="ending">Ending soon</option><option value="low">Lowest price</option></select>
      {filtered && <button className="text-button" onClick={() => set(start)}><X/> Clear</button>}
    </div>
    {error ? <div className="empty"><b role="alert">{error}</b><button className="button" onClick={() => setAttempt(attempt + 1)}>Try again</button></div>
      : !items ? <p className="lead" role="status">Loading…</p>
      : items.length ? <ul className="items">{items.map(x => <ItemCard key={x.id} item={x}/>)}</ul>
      : <div className="empty"><b>{filtered ? 'Nothing matches yet' : 'No items yet'}</b><p>{filtered ? 'Try another word or clear the filters.' : 'Be the first to sell something.'}</p><Link className="button primary" href="/marketplace/sell">Sell something</Link></div>}
    {more && !error && <button className="button wide" onClick={() => setOffset(offset + PAGE)}>Show more</button>}
  </main>;
}
