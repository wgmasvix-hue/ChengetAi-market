'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { errorText, market, type ManagedBusiness } from '../lib/market';
import { international } from '../lib/phone';
import Dialog from './dialog';
import ShareButtons from './share-buttons';

export default function ManagedBusinessCard({ business: b, orders, onChange }: { business: ManagedBusiness; orders: number; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (field: string) => String(form.get(field) ?? '').trim();
    const phone = value('phone');
    setBusy(true);
    setError('');
    try {
      await market('edit', { p_slug: b.slug, p_landmark: value('landmark'), p_address: value('address'), p_hours: value('hours'), p_phone: !phone || phone.startsWith('+') ? phone : international(phone), p_description: value('description') }, 'directory');
      setOpen(false);
      setSaved(true);
      onChange();
    } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }

  return <li className="card">
    <span className="tag">You manage this</span>
    <h3><a href={`/business/${b.slug}`}>{b.name}</a></h3>
    {!b.phone && <p>Add a phone number so customers can reach you.</p>}
    {!b.hours && <p>Add your opening hours.</p>}
    {saved && <p role="status">Saved. Customers will see it in about two minutes.</p>}
    <div className="contact"><Link className="button primary" href={`/marketplace/business/${b.slug}`}>Orders and products{orders > 0 && <span className="badge">{orders}</span>}</Link><button className="button" onClick={() => { setError(''); setOpen(true); }}>Edit details</button></div>
    <div className="contact"><ShareButtons business={{ slug: b.slug, name: b.name, hub: b.area, cat: '', detail: '', source: '' }}/></div>
    {open && <Dialog title={b.name} onClose={() => setOpen(false)}>
      <form onSubmit={submit}>
        <label>Public phone<input name="phone" type="tel" maxLength={24} defaultValue={b.phone ?? ''} placeholder="0771234567"/></label>
        <label>Hours<input name="hours" maxLength={200} defaultValue={b.hours ?? ''} placeholder="Mon-Sat 8am to 6pm"/></label>
        <label>Where it is<input name="landmark" maxLength={200} defaultValue={b.landmark ?? ''}/></label>
        <label>Address<input name="address" maxLength={200} defaultValue={b.address ?? ''}/></label>
        <label>What you offer<textarea name="description" rows={4} maxLength={3000} defaultValue={b.description ?? ''}/></label>
        <p>To change the name, category or area, message us on WhatsApp.</p>
        {error && <p className="error" role="alert">{error}</p>}<br/>
        <button className="button primary wide" disabled={busy}>{busy ? 'Please wait…' : 'Save changes'}</button>
      </form>
    </Dialog>}
  </li>;
}
