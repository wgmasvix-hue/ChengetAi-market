'use client';

import { useState } from 'react';
import { Apple, ChevronDown, GraduationCap, Hammer, Heart, HeartPulse, LucideIcon, MapPin, Palette, ShoppingBasket, Sprout, Store, TentTree, Utensils, Wrench } from 'lucide-react';
import type { Business } from '../lib/businesses';
import { remember } from '../lib/memory';
import ContactButtons from './contact-buttons';

export const categoryIcons: Record<string, LucideIcon> = {
  'Groceries & retail': ShoppingBasket, 'Markets & produce': Apple, 'Health & wellness': HeartPulse, 'Agriculture': Sprout,
  'Hardware & building': Hammer, 'Food & drink': Utensils, 'Shopping centres': Store, 'Services': Wrench,
  'Arts & crafts': Palette, 'Tourism & accommodation': TentTree, 'Education & community': GraduationCap,
};

type Props = { business: Business; saved: boolean; hidden?: boolean; onClaim: () => void };

export default function BusinessCard({ business: b, saved, hidden, onClaim }: Props) {
  const [open, setOpen] = useState(false);
  const Icon = categoryIcons[b.cat] ?? Store;

  return <li className="card" hidden={hidden}>
    <div className="card-main">
      <span className="card-icon"><Icon/></span>
      <div className="card-text">
        <h3>{b.name}</h3>
        <p className="card-kind">{b.cat} · {b.hub}</p>
        <p className="card-place"><MapPin/> {b.detail}</p>
      </div>
      <button className="icon-button save" aria-pressed={saved} aria-label={`Save ${b.name}`} onClick={() => remember.toggleSaved(b.name)}><Heart/></button>
    </div>
    {b.phone && <ContactButtons name={b.name} phone={b.phone}/>}
    <button className="text-button" aria-expanded={open} aria-label={`Details for ${b.name}`} onClick={() => setOpen(!open)}>{open ? 'Hide details' : b.phone ? 'Details' : 'Details · no phone number yet'} <ChevronDown/></button>
    {open && <div className="card-details">
      {b.description && <p>{b.description}</p>}
      <dl>
        {b.address && <div><dt>Address</dt><dd>{b.address}</dd></div>}
        {b.hours && <div><dt>Hours</dt><dd>{b.hours}</dd></div>}
        {b.rating && <div><dt>Public rating</dt><dd>{b.rating}</dd></div>}
        <div><dt>Source</dt><dd>{b.source}. Not yet confirmed by the owner.</dd></div>
      </dl>
      <button className="button" aria-label={`Claim ${b.name}`} onClick={onClaim}>Is this your business? Claim it</button>
    </div>}
  </li>;
}
