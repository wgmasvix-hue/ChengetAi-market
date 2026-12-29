'use client';

import { FormEvent, useState } from 'react';
import { MessageCircle, ShieldCheck, X } from 'lucide-react';
import { teamWhatsappHref } from '../lib/phone';

type Business = { name: string; cat: string; hub: string };
const areas = ['Showground', 'Mungate', 'Mverechena', 'Other Domboshava'];
const categories = ['Groceries & retail', 'Markets & produce', 'Health & wellness', 'Agriculture', 'Hardware & building', 'Food & drink', 'Shopping centres', 'Services', 'Arts & crafts', 'Tourism & accommodation', 'Education & community', 'Other'];

export default function WhatsappSubmission({ business, onClose }: { business: Business | null; onClose: () => void }) {
  const [link, setLink] = useState('');

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (key: string) => String(form.get(key) ?? '').trim();
    const lines = business
      ? ['Hello, I would like to claim a listing on ChengetAi Market.', `Business: ${business.name}`, `Area: ${business.hub}`, `My name: ${value('name')}`, `My role: ${value('role')}`]
      : ['Hello, I would like to suggest a business for ChengetAi Market.', `Business: ${value('business')}`, `Category: ${value('category')}`, `Area: ${value('area')}`,
          value('landmark') && `Landmark: ${value('landmark')}`, value('phone') && `Business phone: ${value('phone')}`, value('description') && `Description: ${value('description')}`, `My name: ${value('name')}`];
    const href = teamWhatsappHref(lines.filter(Boolean).join('\n'));
    setLink(href);
    window.open(href, '_blank', 'noopener,noreferrer');
  }

  return <div className="backdrop" onClick={onClose}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="submission-title" onClick={e => e.stopPropagation()}>
    <button className="close" onClick={onClose} aria-label="Close"><X/></button>
    <label className="eyebrow">{business ? 'BUSINESS OWNERS' : 'COMMUNITY'}</label>
    <h2 id="submission-title">{business ? 'Claim an existing listing' : 'Suggest a business'}</h2>
    <p>{business ? `Request to manage ${business.name}.` : 'Help neighbours discover a local business.'} We will open WhatsApp with your details filled in. Nothing is sent until you press send there.</p>
    <form onSubmit={submit} onChange={() => setLink('')}>
      <label>Your name<input name="name" required minLength={2} maxLength={120} placeholder="Full name"/></label>
      {business
        ? <label>Your role<select name="role"><option>Owner</option><option>Manager</option><option>Authorised representative</option></select></label>
        : <>
          <label>Business name<input name="business" required minLength={2} maxLength={120} placeholder="Shop or business name"/></label>
          <label>Category<select name="category">{categories.map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Neighbourhood<select name="area">{areas.map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Landmark / location (optional)<input name="landmark" maxLength={180} placeholder="Nearby centre, road or landmark"/></label>
          <label>Business phone (optional)<input name="phone" type="tel" maxLength={30} placeholder="+263…"/></label>
          <label>Description (optional)<textarea name="description" rows={3} maxLength={500} placeholder="What does this business offer?"/></label>
        </>}
      <div className="notice"><ShieldCheck/> {business ? 'We review every claim before changing a listing. Sending a message does not prove ownership.' : 'We review every suggestion before adding it to the directory.'}</div>
      <button className="submit" type="submit">Continue on WhatsApp <MessageCircle/></button>
    </form>
    {link && <p role="status">Press send in WhatsApp to finish. If it did not open, <a href={link} target="_blank" rel="noopener noreferrer">open WhatsApp here</a>.</p>}
  </div></div>;
}
