'use client';

import { inPlace } from '../lib/areas';
import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import ContactButtons from './contact-buttons';
import { businessPlace, businesses as listed, slugOf, type Business } from '../lib/businesses';
import { checkDeals, deals, todayInZimbabwe } from '../lib/deals';
import { useLanguage } from '../lib/language';

checkDeals(listed);
const slugFor = (name: string) => slugOf(listed.find(b => b.name === name)!);

const formatDate = (day: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

export default function DealsSection({ businesses, area = '', only }: { businesses: Business[]; area?: string; only?: Business }) {
  const { t, label } = useLanguage();
  // The page is prerendered, so the date must come from the visitor's browser.
  const [today, setToday] = useState('');
  useEffect(() => setToday(todayInZimbabwe()), []);

  const current = today ? deals.filter(d => d.ends >= today && (!only || slugFor(d.business) === slugOf(only))).sort((a, b) => a.ends.localeCompare(b.ends)) : [];
  if (current.length === 0) return null;
  const rows = current.flatMap(deal => {
    const business = businesses.find(b => slugOf(b) === slugFor(deal.business));
    return business && inPlace(business.hub, area) ? [{ deal, business }] : [];
  });

  return <section className="band" id="deals">
    <h2>{only ? t('Current deals') : area ? t('Deals near you in {area}', { area: label(area) }) : t('Deals near you')}</h2>
    <p className="lead">{t('Confirm the price and stock with the business before you travel.')}</p>
    {rows.length === 0 && <p>{t('No current deals in {area}. Choose another area below.', { area: label(area) })}</p>}
    <ul className="deal-grid">{rows.map(({ deal, business }) => <li className="card" key={`${deal.business}|${deal.title}`}>
      <div className="deal-top"><strong>{deal.price}</strong><span>{deal.ends === today ? t('Ends today') : t('Until {date}', { date: formatDate(deal.ends) })}</span></div>
      <h3>{deal.title}</h3>
      {deal.note && <p>{deal.note}</p>}
      <p className="card-place"><MapPin/> {business.name}, {businessPlace(business)}</p>
      {business.phone && <ContactButtons name={business.name} phone={business.phone} about={deal.title}/>}
    </li>)}</ul>
  </section>;
}
