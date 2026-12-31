'use client';

import AreaOptions from './area-options';
import { areas } from '../lib/areas';
import { FormEvent, useEffect, useState } from 'react';
import { Camera, MessageCircle } from 'lucide-react';
import { useLanguage } from '../lib/language';
import { marketCategories, money, serviceCategories } from '../lib/market';
import { categoryFromSlug } from '../lib/market-categories';
import { remember, useMemory } from '../lib/memory';
import { international, teamWhatsappHref } from '../lib/phone';

const conditions = ['New', 'Used, good', 'Used, has faults', 'Does not apply'];

// For people who would rather type a message than fill in a form.
const quick = 'Hello, I want to sell on ChengetAi Marketplace.\nItem: \nPrice: US$\nArea: \nName: \nPhone for buyers: \nMy name and this number can be shown with the item: YES\nI will send the photos next in this chat.';

// Until Supabase is configured, items reach the team on WhatsApp.
export default function WhatsappSell() {
  const { t, label } = useLanguage();
  const memory = useMemory();
  const [category, setCategory] = useState('');
  // Category tiles open this form with the type already chosen.
  useEffect(() => { setCategory(categoryFromSlug(new URLSearchParams(window.location.search).get('type')) ?? ''); }, []);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const service = serviceCategories.includes(category);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (field: string) => String(form.get(field) ?? '').trim();
    const phone = international(value('phone'));
    if (!/^\+\d{10,15}$/.test(phone)) { setError(t('Check the phone number. Example: 077 123 4567')); return; }
    setError('');
    // The team reads these, so they stay in English.
    const href = teamWhatsappHref([
      'Hello, I want to sell on ChengetAi Marketplace.', `Item: ${value('title')}`, `Category: ${category}`,
      `Price: ${service ? 'from ' : ''}${money(Number(value('price')))}${form.has('offers') ? ' (open to offers)' : ''}`,
      value('condition') && `Condition: ${value('condition')}`, value('description') && `Description: ${value('description')}`, `Area: ${value('area')}`,
      value('landmark') && `Landmark: ${value('landmark')}`, `Name: ${value('name')}`, `Phone for buyers: ${phone}`,
      'I agree that my name and this phone number are shown with the item.', 'I will send the photos next in this chat.',
    ].filter(Boolean).join('\n'));
    remember.name(value('name'));
    setLink(href);
    window.open(href, '_blank', 'noopener,noreferrer');
  }

  return <main className="market narrow">
    <h1>{t('Sell something')}</h1>
    <p className="lead">{t('Free. We check each item before it goes live. Buyers pay you directly.')}</p>
    <a className="button wide" href={teamWhatsappHref(quick)} target="_blank" rel="noopener noreferrer"><MessageCircle/> {t('Skip the form: just WhatsApp us')}</a>
    <form className="form" onSubmit={submit} onChange={() => setLink('')}>
      <label>{t('What are you selling?')}<input name="title" required minLength={4} maxLength={90} placeholder={t('e.g. 4 plastic garden chairs')}/></label>
      <label>{t('Type of item')}<select required value={category} onChange={e => setCategory(e.target.value)}><option value="" disabled>{t('Choose one')}</option>{marketCategories.map(x => <option key={x} value={x}>{label(x)}</option>)}</select></label>
      <label>{t(service ? 'Price from' : 'Price')}<div className="money">US$<input name="price" type="number" inputMode="decimal" step="0.01" min="0.01" max="1000000" required/></div></label>
      <label className="check"><input type="checkbox" name="offers"/> <span>{t('Buyers can offer another price')}</span></label>
      <label>{t('Area')}<select name="area" required defaultValue={areas.includes(memory.area) ? memory.area : ''} key={memory.area}><option value="" disabled>{t('Choose one')}</option><AreaOptions/></select></label>
      <label>{t('Your name')}<input name="name" key={`name ${memory.name}`} autoComplete="name" required minLength={2} maxLength={120} defaultValue={memory.name}/></label>
      <label>{t('Phone number for buyers')}<input name="phone" type="tel" autoComplete="tel" required maxLength={20} placeholder="077 123 4567"/></label>
      <label className="check"><input type="checkbox" name="agree" required/> <span>{t('Show my name and this phone number with the item, so buyers can contact me.')}</span></label>
      <details><summary>{t('Add more details (optional)')}</summary><div className="form">
        {!service && <label>{t('Condition')}<select name="condition" defaultValue=""><option value="">{t('Choose one')}</option>{conditions.map(x => <option key={x} value={x}>{label(x)}</option>)}</select></label>}
        <label>{t('Description')}<textarea name="description" rows={4} maxLength={1000} placeholder={t('Size, quantity, age, and any faults')}/></label>
        <label>{t('Landmark (optional)')}<input name="landmark" maxLength={180} placeholder={t('Nearby shop, school or road')}/></label>
      </div></details>
      <div className="notice"><Camera/><span>{t('Next, WhatsApp opens with these details filled in. Press send, then send up to 5 photos in the same chat.')}</span></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary wide"><MessageCircle/> {t('Continue on WhatsApp')}</button>
    </form>
    {link && <p className="lead" role="status">{t('Press send in WhatsApp to finish. If it did not open,')} <a href={link} target="_blank" rel="noopener noreferrer">{t('open WhatsApp here')}</a>.</p>}
  </main>;
}
