'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Megaphone, Heart, MessageCircleQuestion, Phone, Plus, Search, ShoppingBag, Store, X } from 'lucide-react';
import AlertCount from './alert-count';
import BusinessCard from './business-card';
import Carousel from './carousel';
import CategoryCarousel from './category-carousel';
import CategoryIcon from './category-icon';
import DealsSection from './deals-section';
import InstallApp from './install-app';
import ItemCard from './item-card';
import RequestForm from './request-form';
import AdSlot from './ad-slot';
import AreaOptions from './area-options';
import { areaGroups, inPlace, isPlace } from '../lib/areas';
import Dialog from './dialog';
import Submission from './submission';
import { businessPlace, categories, slugOf, type Business } from '../lib/businesses';
import type { Ad } from '../lib/ads';
import { advertiseHref } from '../lib/phone';
import { onlineSubmissions, showPreviews } from '../lib/features';
import { signOut, type Item } from '../lib/market';
import { categoryPath } from '../lib/market-categories';
import { remember, useMemory } from '../lib/memory';
import { LanguageButton, useLanguage } from '../lib/language';
import { searchWords } from '../lib/shona';

const PAGE = 12;
// Kept while the site stays open, so Back from a business returns to the same list.
let last = { query: '', category: '', phoneOnly: false, limit: PAGE };
const searchText = (b: Business) => [b.name, b.cat, businessPlace(b), b.detail, b.address, b.description, searchWords[b.cat]].join(' ').toLowerCase();

export default function Directory({ businesses, ad, items }: { businesses: Business[]; ad: Ad | null; items: Item[] }) {
  const byName = (names: string[]) => names.flatMap(name => businesses.find(b => b.name === name) ?? []);
  const memory = useMemory();
  const { t, label } = useLanguage();
  const area = isPlace(memory.area) ? memory.area : '';
  const [tab, setTab] = useState<'all' | 'saved'>('all');
  const [query, setQuery] = useState(last.query);
  const [category, setCategory] = useState(last.category);
  const [phoneOnly, setPhoneOnly] = useState(last.phoneOnly);
  const [limit, setLimit] = useState(last.limit);
  useEffect(() => { last = { query, category, phoneOnly, limit }; }, [query, category, phoneOnly, limit]);
  const [adding, setAdding] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [request, setRequest] = useState<string | null>(null);

  const rows = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    // Businesses people can reach today come first.
    return [...businesses.filter(b => b.phone), ...businesses.filter(b => !b.phone)].filter(b => inPlace(b.hub, area) && (!category || b.cat === category) && (!phoneOnly || b.phone) && words.every(w => searchText(b).includes(w)));
  }, [area, businesses, category, phoneOnly, query]);
  // What people type to find a shop may also be for sale here.
  const forSale = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter(x => words.every(w => `${x.title} ${x.category}`.toLowerCase().includes(w))).slice(0, 10);
  }, [items, query]);
  const saved = byName(memory.saved);
  const recent = byName(memory.recent).filter(b => !memory.saved.includes(b.name));
  const count = t(rows.length === 1 ? '{n} business' : '{n} businesses', { n: rows.length });
  const sketch = !area || inPlace(area, 'Domboshava') || area === 'Domboshava'; // the only place drawn so far
  const filtered = Boolean(area || category || phoneOnly || query);

  const goTo = (next: 'all' | 'saved') => { setTab(next); document.getElementById('directory')?.scrollIntoView(); };
  const setArea = (value: string) => { remember.area(value); setLimit(PAGE); };
  const pickCategory = (value: string) => { setCategory(value); setLimit(PAGE); };
  const clearFilters = () => { setArea(''); setCategory(''); setPhoneOnly(false); setQuery(''); setLimit(PAGE); };
  const search = (e: FormEvent) => { e.preventDefault(); remember.searched(query); (document.activeElement as HTMLElement | null)?.blur(); goTo('all'); };
  const forget = () => { if (window.confirm(t('Forget your saved businesses, recent contacts, searches, area and name on this device, and sign out?'))) { clearFilters(); remember.forgetAll(); signOut(); window.caches?.delete('pages-v1'); } };
  const card = (b: Business, hidden = false) => <BusinessCard key={slugOf(b)} business={b} hidden={hidden}/>;

  return <>
    <a className="skip" href="#directory">{t('Skip to the directory')}</a>
    <header className="top">
      <a className="brand" href="#top"><i><Store/></i><span>ChengetAi Market</span></a>
      <nav aria-label="Main">
        <button onClick={() => goTo('all')}>{t('Directory')}</button>
        <button onClick={() => goTo('saved')}>{t('Saved')} ({saved.length})</button>
        <button onClick={() => setRequest('')}>{t('Ask for something')}</button>
        <Link href="/marketplace">{t('Marketplace')}</Link>
        {showPreviews && <a href="/rides">Rides</a>}
      </nav>
      <LanguageButton/>
      <button className="button primary" onClick={() => setAdding(true)}><Plus/> {t('Add a business')}</button>
    </header>

    <main id="top">
      <section className="hero band">
        <div>
          <h1>{t('Find the good things nearby')}</h1>
          <p>{t('Shops, markets and services in Harare and Domboshava. Call or WhatsApp them directly.')}</p>
          <form className="search" role="search" onSubmit={search}>
            <Search/>
            <input type="search" enterKeyHint="search" aria-label={t('Search businesses')} list="recent-searches" value={query} onChange={e => { setQuery(e.target.value); setTab('all'); setLimit(PAGE); }} placeholder={t('Cement, pharmacy, groceries…')}/>
            <datalist id="recent-searches">{memory.searches.map(x => <option key={x} value={x}/>)}</datalist>
            <button className="button primary" type="submit">{t('Search')}</button>
          </form>
        </div>
        <div className="scene" aria-hidden="true"><i className="sun"/><i className="hill far"/><i className="hill near"/><i className="rock"/><i className="road"/></div>
      </section>

      <Link className="band to-market" href="/marketplace"><ShoppingBag/><span><b>{t('Marketplace')}</b>{t('Buy and sell with people near you')}</span><ArrowRight/></Link>
      <div className="band market-strip">{forSale.length ? <><h2>{t('For sale')}</h2><Carousel label={t('For sale')}>{forSale.map(x => <ItemCard key={x.id} item={x}/>)}</Carousel></> : <CategoryCarousel href={categoryPath}/>}</div>

      <AdSlot ad={ad}/>

      <DealsSection businesses={businesses} area={area}/>

      <section className="band" id="directory">
        <div className="tabs" role="group" aria-label="Show">
          <button aria-pressed={tab === 'all'} onClick={() => setTab('all')}><Store/> {t('Directory')}</button>
          <button aria-pressed={tab === 'saved'} onClick={() => setTab('saved')}><Heart/> {t('Saved')} ({saved.length})</button>
        </div>

        {tab === 'saved' ? <div className="saved">
          <h2>{t('Saved businesses')}</h2>
          {saved.length ? <ul className="cards">{saved.map(b => card(b))}</ul>
            : <div className="empty"><Heart/><b>{t('Nothing saved yet')}</b><p>{t('Tap the heart on a business to keep it here.')}</p><button className="button" onClick={() => setTab('all')}>{t('Browse the directory')}</button></div>}
          {recent.length > 0 && <><h2>{t('Recently contacted')}</h2><ul className="cards">{recent.map(b => card(b))}</ul></>}
          <p className="lead">{t('Kept only in this browser on this device. Clearing your browser data removes it.')}</p>
          <button className="text-button" onClick={forget}>{t('Forget everything on this device')}</button>
        </div> : <>
          <h2>{t('Local businesses')}</h2>
          <div className="filters"><label className="area-pick"><MapPin/><select aria-label={t('Area')} value={area} onChange={e => setArea(e.target.value)}><option value="">{t('All areas')} ({businesses.length})</option><AreaOptions used={businesses.map(b => b.hub)}/></select></label>
            <button className="toggle" aria-pressed={phoneOnly} onClick={() => { setPhoneOnly(!phoneOnly); setLimit(PAGE); }}><Phone/> {t('With phone')}</button></div>
          <div className="chips scroll" role="group" aria-label={t('Category')}>
            {categories.map(x => <button key={x} aria-pressed={category === x} onClick={() => pickCategory(category === x ? '' : x)}><CategoryIcon category={x}/> {label(x)}</button>)}
          </div>
          <div className="toolbar">
            <b role="status">{area ? t('{count} in {area}', { count, area: label(area) }) : count}</b>
            {filtered && <button className="text-button" onClick={clearFilters}><X/> {t('Clear')}</button>}
          </div>
          <div className={sketch ? 'results' : undefined}>
            <div>
              <ul className="cards">{rows.map((b, i) => card(b, i >= limit))}</ul>
              {rows.length > limit && <button className="button wide" onClick={() => setLimit(limit + PAGE)}>{t('Show {n} more', { n: Math.min(PAGE, rows.length - limit) })}</button>}
              {rows.length > 0 && <p className="lead">{t('Details come from public sources. Confirm them before you travel.')}</p>}
              {rows.length === 0 && <div className="empty"><Search/><b>{t('No matching businesses yet')}</b><p>{t('We can ask local shops for you.')}</p><button className="button primary" onClick={() => setRequest(query.trim())}>{t('Ask on WhatsApp')}</button>
                {(area || category || phoneOnly) && <button className="button" onClick={() => { setArea(''); setCategory(''); setPhoneOnly(false); }}>{t('Search everywhere')}</button>}</div>}
            </div>
            {sketch && <aside className="map" aria-label={t('Area sketch')}>
              <div className="map-canvas"><i className="river"/><i className="path a"/><i className="path b"/>
                {areaGroups[0].areas.slice(0, 3).map((x, i) => <button key={x} className={`map-pin p${i}`} aria-pressed={area === x} onClick={() => setArea(area === x ? '' : x)}>{x}</button>)}</div>
              <p>{t('A sketch of Domboshava, not to scale. Tap an area to filter. Shop pins will appear once locations are confirmed.')}</p>
            </aside>}
          </div>
        </>}
      </section>

      <section className="band help">
        <div><MessageCircleQuestion/><h2>{t("Can't find what you need?")}</h2><p>{t("Tell us the item or service and your budget. We'll ask local businesses for you on WhatsApp.")}</p><button className="button primary" onClick={() => setRequest('')}>{t('Ask for something')}</button></div>
        <div><Store/><h2>{t('Own or know a business?')}</h2><p>{t("Add it to the directory for free. If it's already listed, open its details to claim it.")}</p><button className="button" onClick={() => setAdding(true)}>{t('Add a business')}</button></div>
        <div><Megaphone/><h2>{t('Advertise with us')}</h2><p>{t('Show your business or offer at the top of this page and the marketplace.')}</p><a className="button" href={advertiseHref} target="_blank" rel="noopener noreferrer">{t('Ask about adverts')}</a></div>
        <InstallApp/>
      </section>
    </main>

    <footer className="band"><b>ChengetAi Market</b><span>{t('Harare and Domboshava, Zimbabwe')} · © 2026</span></footer>

    <nav className="bottom" aria-label="Quick actions">
      <button aria-current={tab === 'all'} onClick={() => goTo('all')}><Store/> {t('Directory')}</button>
      <Link href="/marketplace"><ShoppingBag/> {t('Market')}{onlineSubmissions && <AlertCount/>}</Link>
      <button aria-current={tab === 'saved'} onClick={() => goTo('saved')}><Heart/> {t('Saved')}{saved.length > 0 && ` (${saved.length})`}</button>
      <button onClick={() => setRequest('')}><MessageCircleQuestion/> {t('Ask')}</button>
      <button onClick={() => setChoosing(true)}><Plus/> {t('Add')}</button>
    </nav>

    {choosing && <Dialog title={t('What do you want to add?')} onClose={() => setChoosing(false)}><div className="choose">
      <Link className="button primary" href="/marketplace/sell"><ShoppingBag/> {t('Something to sell')}</Link>
      <button className="button" onClick={() => { setChoosing(false); setAdding(true); }}><Store/> {t('A business')}</button>
    </div></Dialog>}
    {adding && <Submission business={null} onClose={() => setAdding(false)}/>}
    {request !== null && <RequestForm item={request} area={area} onClose={() => setRequest(null)}/>}
  </>;
}
