'use client';

import { FormEvent, useMemo, useState } from 'react';
import { Heart, List, Map as MapIcon, MessageCircleQuestion, Phone, Plus, Search, Store, X } from 'lucide-react';
import BusinessCard, { categoryIcons } from '../components/business-card';
import BusinessSubmission from '../components/business-submission';
import DealsSection from '../components/deals-section';
import RequestForm from '../components/request-form';
import WhatsappSubmission from '../components/whatsapp-submission';
import { areas, businesses, categories, type Business } from '../lib/businesses';
import { onlineSubmissions, showPreviews } from '../lib/features';
import { remember, useMemory } from '../lib/memory';

const Submission = onlineSubmissions ? BusinessSubmission : WhatsappSubmission;
const PAGE = 12;
const searchText = new Map(businesses.map(b => [b.name, [b.name, b.cat, b.hub, b.detail, b.address, b.description].join(' ').toLowerCase()]));
const byName = (names: string[]) => names.flatMap(name => businesses.find(b => b.name === name) ?? []);
// Businesses people can reach today come first.
const ordered = [...businesses.filter(b => b.phone), ...businesses.filter(b => !b.phone)];

export default function Home() {
  const memory = useMemory();
  const area = areas.includes(memory.area) ? memory.area : '';
  const [tab, setTab] = useState<'all' | 'saved'>('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [phoneOnly, setPhoneOnly] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [claim, setClaim] = useState<Business | null | undefined>(undefined);
  const [request, setRequest] = useState<string | null>(null);

  const rows = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return ordered.filter(b => (!area || b.hub === area) && (!category || b.cat === category) && (!phoneOnly || b.phone) && words.every(w => searchText.get(b.name)!.includes(w)));
  }, [area, category, phoneOnly, query]);
  const saved = byName(memory.saved);
  const recent = byName(memory.recent).filter(b => !memory.saved.includes(b.name));
  const filtered = Boolean(area || category || phoneOnly || query);

  const goTo = (next: 'all' | 'saved') => { setTab(next); document.getElementById('directory')?.scrollIntoView(); };
  const setArea = (value: string) => { remember.area(value); setLimit(PAGE); };
  const pickCategory = (value: string) => { setCategory(value); setLimit(PAGE); };
  const clearFilters = () => { setArea(''); setCategory(''); setPhoneOnly(false); setQuery(''); };
  const search = (e: FormEvent) => { e.preventDefault(); remember.searched(query); (document.activeElement as HTMLElement | null)?.blur(); goTo('all'); };
  const forget = () => { if (window.confirm('Forget your saved businesses, recent contacts, searches, area and name on this device?')) remember.forgetAll(); };
  const card = (b: Business, hidden = false) => <BusinessCard key={b.name} business={b} saved={memory.saved.includes(b.name)} hidden={hidden} onClaim={() => setClaim(b)}/>;

  return <>
    <a className="skip" href="#directory">Skip to the directory</a>
    <header className="top">
      <a className="brand" href="#top"><i><Store/></i><span>ChengetAi Market</span></a>
      <nav aria-label="Main">
        <button onClick={() => goTo('all')}>Directory</button>
        <button onClick={() => goTo('saved')}>Saved ({saved.length})</button>
        <button onClick={() => setRequest('')}>Ask for something</button>
        {showPreviews && <><a href="/marketplace">Marketplace</a><a href="/rides">Rides</a></>}
      </nav>
      <button className="button primary" onClick={() => setClaim(null)}><Plus/> Add a business</button>
    </header>

    <main id="top">
      <section className="hero band">
        <div>
          <h1>Find the good things nearby</h1>
          <p>Shops, markets and services in Domboshava. Call or WhatsApp them directly.</p>
          <form className="search" role="search" onSubmit={search}>
            <Search/>
            <input type="search" enterKeyHint="search" aria-label="Search businesses" list="recent-searches" value={query} onChange={e => { setQuery(e.target.value); setTab('all'); setLimit(PAGE); }} placeholder="Cement, pharmacy, groceries…"/>
            <datalist id="recent-searches">{memory.searches.map(x => <option key={x} value={x}/>)}</datalist>
            <button className="button primary" type="submit">Search</button>
          </form>
        </div>
        <div className="scene" aria-hidden="true"><i className="sun"/><i className="hill far"/><i className="hill near"/><i className="rock"/><i className="road"/></div>
      </section>

      <DealsSection area={area}/>

      <section className="band" id="directory">
        <div className="tabs" role="group" aria-label="Show">
          <button aria-pressed={tab === 'all'} onClick={() => setTab('all')}><Store/> Directory</button>
          <button aria-pressed={tab === 'saved'} onClick={() => setTab('saved')}><Heart/> Saved ({saved.length})</button>
        </div>

        {tab === 'saved' ? <div className="saved">
          <h2>Saved businesses</h2>
          {saved.length ? <ul className="cards">{saved.map(b => card(b))}</ul>
            : <div className="empty"><Heart/><b>Nothing saved yet</b><p>Tap the heart on a business to keep it here.</p><button className="button" onClick={() => setTab('all')}>Browse the directory</button></div>}
          {recent.length > 0 && <><h2>Recently contacted</h2><ul className="cards">{recent.map(b => card(b))}</ul></>}
          <p className="lead">Kept only in this browser on this device. Clearing your browser data removes it.</p>
          <button className="text-button" onClick={forget}>Forget everything on this device</button>
        </div> : <>
          <h2>Local businesses</h2>
          <div className="chips scroll" role="group" aria-label="Area">
            {['', ...areas].map(x => <button key={x} aria-pressed={area === x} onClick={() => setArea(x)}>{x || 'All areas'}</button>)}
          </div>
          <div className="chips scroll" role="group" aria-label="Category">
            {categories.map(x => { const Icon = categoryIcons[x]; return <button key={x} aria-pressed={category === x} onClick={() => pickCategory(category === x ? '' : x)}><Icon/> {x}</button>; })}
          </div>
          <div className="toolbar">
            <b role="status">{rows.length} {rows.length === 1 ? 'business' : 'businesses'}{area && ` in ${area}`}</b>
            <button className="toggle" aria-pressed={phoneOnly} onClick={() => { setPhoneOnly(!phoneOnly); setLimit(PAGE); }}><Phone/> With phone</button>
            <button className="toggle map-toggle" aria-pressed={showMap} onClick={() => setShowMap(!showMap)}>{showMap ? <List/> : <MapIcon/>} {showMap ? 'Hide map' : 'Map'}</button>
            {filtered && <button className="text-button" onClick={clearFilters}><X/> Clear</button>}
          </div>
          <p className="lead">Details come from public sources. Confirm them before you travel.</p>

          <div className="results">
            <div>
              <ul className="cards">{rows.map((b, i) => card(b, i >= limit))}</ul>
              {rows.length > limit && <button className="button wide" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, rows.length - limit)} more</button>}
              {rows.length === 0 && <div className="empty"><Search/><b>No matching businesses yet</b><p>We can ask local shops for you.</p><button className="button primary" onClick={() => setRequest(query.trim())}>Ask on WhatsApp</button></div>}
            </div>
            <aside className={showMap ? 'map show' : 'map'} aria-label="Area sketch">
              <div className="map-canvas"><i className="river"/><i className="path a"/><i className="path b"/>
                {areas.slice(0, 3).map((x, i) => <button key={x} className={`map-pin p${i}`} aria-pressed={area === x} onClick={() => setArea(area === x ? '' : x)}>{x}</button>)}</div>
              <p>A sketch, not to scale. Tap an area to filter. Shop pins will appear once locations are confirmed.</p>
            </aside>
          </div>
        </>}
      </section>

      <section className="band help">
        <div><MessageCircleQuestion/><h2>Can&apos;t find what you need?</h2><p>Tell us the item or service and your budget. We&apos;ll ask local businesses for you on WhatsApp.</p><button className="button primary" onClick={() => setRequest('')}>Ask for something</button></div>
        <div><Store/><h2>Own or know a business?</h2><p>Add it to the directory for free. If it&apos;s already listed, open its details to claim it.</p><button className="button" onClick={() => setClaim(null)}>Add a business</button></div>
      </section>
    </main>

    <footer className="band"><b>ChengetAi Market</b><span>Starting in Domboshava, Zimbabwe · © 2026</span></footer>

    <nav className="bottom" aria-label="Quick actions">
      <button aria-current={tab === 'all'} onClick={() => goTo('all')}><Store/> Directory</button>
      <button aria-current={tab === 'saved'} onClick={() => goTo('saved')}><Heart/> Saved{saved.length > 0 && ` (${saved.length})`}</button>
      <button onClick={() => setRequest('')}><MessageCircleQuestion/> Ask</button>
      <button onClick={() => setClaim(null)}><Plus/> Add</button>
    </nav>

    {claim !== undefined && <Submission business={claim} onClose={() => setClaim(undefined)}/>}
    {request !== null && <RequestForm item={request} area={area} onClose={() => setRequest(null)}/>}
  </>;
}
