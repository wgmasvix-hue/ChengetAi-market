'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, MapPin, Share2 } from 'lucide-react';
import { businessPath, type Business } from '../lib/businesses';
import BusinessDetails from './business-details';
import CategoryIcon from './category-icon';
import ClaimButton from './claim-button';
import ContactButtons from './contact-buttons';
import SaveButton from './save-button';

export default function BusinessCard({ business: b, hidden }: { business: Business; hidden?: boolean }) {
  const [open, setOpen] = useState(false);

  return <li className="card" hidden={hidden}>
    <div className="card-main">
      <span className="card-icon"><CategoryIcon category={b.cat}/></span>
      <div className="card-text">
        <h3><Link href={businessPath(b)} prefetch={false}>{b.name}</Link></h3>
        <p className="card-kind">{b.cat} · {b.hub}</p>
        <p className="card-place"><MapPin/> {b.detail}</p>
      </div>
      <SaveButton name={b.name}/>
    </div>
    {b.phone && <ContactButtons name={b.name} phone={b.phone}/>}
    <button className="text-button" aria-expanded={open} aria-label={`Details for ${b.name}`} onClick={() => setOpen(!open)}>{open ? 'Hide details' : b.phone ? 'Details' : 'Details · no phone number yet'} <ChevronDown/></button>
    {open && <div className="card-details">
      <BusinessDetails business={b}/>
      <div className="share">
        <Link className="button" href={businessPath(b)} prefetch={false}><Share2/> Open page to share</Link>
        {!b.confirmed && <ClaimButton business={b}/>}
      </div>
    </div>}
  </li>;
}
