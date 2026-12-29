'use client';

import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import ContactButtons from './contact-buttons';
import { deals, todayInZimbabwe } from '../lib/deals';

type Listing = { name: string; hub: string; detail: string; phone?: string };

const formatDate = (day: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

export default function DealsSection({ listings, hubs }: { listings: Listing[]; hubs: string[] }) {
  // The page is prerendered, so the date must come from the visitor's browser.
  const [today, setToday] = useState('');
  const [hub, setHub] = useState(hubs[0]);
  useEffect(() => setToday(todayInZimbabwe()), []);

  const current = today ? deals.filter(d => d.ends >= today).sort((a, b) => a.ends.localeCompare(b.ends)) : [];
  if (current.length === 0) return null;
  const rows = current.flatMap(deal => {
    const listing = listings.find(b => b.name === deal.business);
    return listing && (hub === hubs[0] || listing.hub === hub) ? [{ deal, listing }] : [];
  });

  return <section className="deals" id="deals">
    <div className="heading"><div><label className="eyebrow">DEALS NEAR YOU</label><h2>Current local offers</h2><p>Confirm the price and stock with the business before you travel.</p></div>
      <select aria-label="Filter deals by area" value={hub} onChange={e => setHub(e.target.value)}>{hubs.map(x => <option key={x}>{x}</option>)}</select></div>
    <div className="deal-grid">{rows.map(({ deal, listing }) => <article className="deal" key={`${deal.business}|${deal.title}`}>
      <div className="deal-top"><strong>{deal.price}</strong><span>{deal.ends === today ? 'Ends today' : `Until ${formatDate(deal.ends)}`}</span></div>
      <h3>{deal.title}</h3>{deal.note && <p>{deal.note}</p>}
      <b>{listing.name}</b><small><MapPin/> {listing.hub} · {listing.detail}</small>
      {listing.phone && <ContactButtons name={listing.name} phone={listing.phone} about={deal.title}/>}
    </article>)}</div>
    {rows.length === 0 && <p>No current deals in {hub}.</p>}
  </section>;
}
