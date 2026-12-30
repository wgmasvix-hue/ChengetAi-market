'use client';

import AreaOptions from './area-options';
import { FormEvent, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { categories } from '../lib/businesses';
import { errorText, submitBusiness } from '../lib/market';
import { remember, useMemory } from '../lib/memory';
import { international } from '../lib/phone';
import Dialog from './dialog';
import { useSignIn } from './sign-in';

type Business = { name: string; cat: string; hub: string };

export default function BusinessSubmission({ business, onClose }: { business: Business | null; onClose: () => void }) {
  const { name } = useMemory();
  const { signedIn, dialog } = useSignIn();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function send(form: FormData) {
    const value = (field: string) => String(form.get(field) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      if (business) {
        remember.name(value('name'));
        await submitBusiness('business-claims', { business_name: business.name, category: business.cat, area: business.hub, claimant_name: value('name'), claimant_role: value('role'), evidence_note: value('evidence') });
      } else {
        await submitBusiness('business-suggestions', { name: value('business'), category: value('category'), area: value('area'), landmark: value('landmark'), phone: value('phone') && international(value('phone')), description: value('description') });
      }
      setDone(true);
    } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    signedIn(() => { send(form); });
  };

  if (done) return <Dialog title="Sent for review" onClose={onClose}>
    <p role="status">{business ? 'We may call you, or the number on the listing, to confirm.' : 'It will appear in the directory once we approve it.'} You can see the result under My items in the marketplace.</p><br/>
    <button className="button primary wide" onClick={onClose}>Done</button>
  </Dialog>;

  return <><Dialog title={business ? 'Claim this listing' : 'Add a business'} onClose={onClose}>
    <p>{business ? `Request to manage ${business.name}.` : 'Your own, or one you know.'}</p>
    <form onSubmit={submit}>
      {business ? <>
        <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={name}/></label>
        <label>Your role<select name="role"><option value="owner">Owner</option><option value="manager">Manager</option><option value="authorized_representative">Authorised representative</option></select></label>
        <label>How can we confirm this? (optional)<textarea name="evidence" rows={3} maxLength={2000} placeholder="e.g. my name is on the shop licence, or call the number on the sign"/></label>
      </> : <>
        <label>Business name<input name="business" required minLength={2} maxLength={120}/></label>
        <label>Category<select name="category">{categories.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Area<select name="area" required defaultValue=""><option value="" disabled>Choose one</option><AreaOptions/></select></label>
        <label>Landmark (optional)<input name="landmark" maxLength={180} placeholder="Nearby centre, road or landmark"/></label>
        <label>Business phone (optional)<input name="phone" type="tel" maxLength={30} placeholder="Only a number they agree to publish"/></label>
        <label>What does it offer? (optional)<textarea name="description" rows={3} maxLength={3000}/></label>
      </>}
      <div className="notice"><ShieldCheck/> We review every request. Your own number is used to sign in and is never published.</div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary wide" disabled={busy}>{busy ? 'Please wait…' : 'Send for review'}</button>
    </form>
  </Dialog>{dialog}</>;
}
