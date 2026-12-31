'use client';

import AreaOptions from './area-options';
import { areas } from '../lib/areas';
import { FormEvent, useState } from 'react';
import { businesses, categories, newSlug, slugOf } from '../lib/businesses';
import { errorText, market, type Person } from '../lib/market';
import { international } from '../lib/phone';
import Dialog from './dialog';
import PersonContact from './person-contact';

type Details = { profile: string; slug: string; name: string; category: string; area: string; landmark: string | null; phone: string | null; description: string | null };
type Claim = Details & { id: string; published: boolean; person: Person; role: string; phone_checked: boolean; evidence: string | null };
type Approved = Details & { address: string | null; hours: string | null; confirmed: boolean };
export type BusinessReview = { claims: Claim[]; suggestions: (Details & { from: string | null })[]; approved: Approved[] };

type Listing = { slug: string; name: string; category: string; area: string; landmark: string; address: string; hours: string; phone: string; description: string; confirmed: boolean };
const roles: Record<string, string> = { owner: 'Owner', manager: 'Manager', authorized_representative: 'Authorised representative' };
const same = (a: { name: string; area: string }, b: { name: string; area: string }) => a.area === b.area && a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
const digits = (phone: string) => phone.replace(/\D/g, '');

// What the site shows now: listings from the code, replaced by approved ones.
function currentListings(approved: Approved[]): Listing[] {
  const live = approved.map(x => ({ ...x, landmark: x.landmark ?? '', address: x.address ?? '', hours: x.hours ?? '', phone: x.phone ?? '', description: x.description ?? '' }));
  return [...live, ...businesses.filter(b => !live.some(x => x.slug === slugOf(b))).map(b => ({ slug: slugOf(b), name: b.name, category: b.cat, area: b.hub,
    landmark: b.detail, address: b.address ?? '', hours: b.hours ?? '', phone: b.phone ?? '', description: b.description ?? '', confirmed: false }))].sort((a, b) => a.name.localeCompare(b.name));
}

function ApproveForm({ item, claim, listings, match, onDone, onClose }: { item: Details; claim?: Claim; listings: Listing[]; match?: Listing; onDone: () => void; onClose: () => void }) {
  const editing = !claim && listings.some(x => x.slug === item.slug);
  const [slug, setSlug] = useState(match?.slug ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const listing = listings.find(x => x.slug === slug);
  // The listing's own details come first; the request only fills the gaps.
  const start = { name: listing?.name ?? item.name, category: listing?.category ?? item.category, area: listing?.area ?? item.area, landmark: listing?.landmark || item.landmark || '',
    address: listing?.address ?? '', hours: listing?.hours ?? '', phone: listing?.phone || item.phone || '', description: listing?.description || item.description || '' };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (field: string) => String(form.get(field) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      await market('approve', {
        p_profile: item.profile, p_claim: claim?.id ?? null, p_slug: slug || newSlug(value('name'), value('area'), listings.map(x => x.slug)), p_existing: Boolean(slug),
        p_name: value('name'), p_category: value('category'), p_area: value('area'), p_landmark: value('landmark'), p_address: value('address'), p_hours: value('hours'),
        p_phone: value('phone').startsWith('+') || !value('phone') ? value('phone') : international(value('phone')), p_description: value('description'),
      }, 'directory');
      onDone();
    } catch (e) { setError(errorText(e)); setBusy(false); }
  }

  return <Dialog title={editing ? 'Edit business' : claim ? 'Approve claim' : 'Approve business'} onClose={onClose}>
    {claim && <p>{claim.person.name} will be recorded as the {claim.role === 'owner' ? 'owner' : 'manager'}, and the listing will say it is confirmed by the owner.</p>}
    <form onSubmit={submit}>
      {!editing && <label>Which listing is this?<select value={slug} onChange={e => setSlug(e.target.value)}><option value="">A new business</option>{listings.map(x => <option key={x.slug} value={x.slug}>{x.name} ({x.area})</option>)}</select></label>}
      <div key={slug}>
        <label>Name<input name="name" required minLength={2} maxLength={120} defaultValue={start.name}/></label>
        <label>Category<select name="category" defaultValue={categories.includes(start.category) ? start.category : 'Services'}>{categories.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Area<select name="area" required defaultValue={areas.includes(start.area) ? start.area : ''}><option value="" disabled>Choose one</option><AreaOptions/></select></label>
        <label>Where it is<input name="landmark" maxLength={200} defaultValue={start.landmark}/></label>
        <label>Address<input name="address" maxLength={200} defaultValue={start.address}/></label>
        <label>Hours<input name="hours" maxLength={200} defaultValue={start.hours}/></label>
        <label>Public phone<input name="phone" type="tel" maxLength={24} defaultValue={start.phone} placeholder="Only with the owner's permission"/></label>
        <label>Description<textarea name="description" rows={3} maxLength={3000} defaultValue={start.description}/></label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}<br/>
      <button className="button primary wide" disabled={busy}>{busy ? 'Please wait…' : editing ? 'Save changes' : 'Approve and publish'}</button>
    </form>
  </Dialog>;
}

export default function BusinessReviewList({ data, kind, onChange }: { data: BusinessReview; kind: 'claims' | 'suggestions' | 'approved'; onChange: () => void }) {
  const [open, setOpen] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const listings = currentListings(data.approved);

  async function reject(item: Details, claim: string | null, question: string) {
    const note = window.prompt(question);
    if (note === null) return;
    setBusy(true);
    setError('');
    try { await market('reject', { p_profile: item.profile, p_claim: claim, p_note: note }, 'directory'); onChange(); } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }
  const form = (id: string, item: Details, match?: Listing, claim?: Claim) => open === id && <ApproveForm item={item} claim={claim} listings={listings} match={match} onClose={() => setOpen('')} onDone={() => { setOpen(''); onChange(); }}/>;
  const rows = data[kind];

  return <>
    {error && <p className="error" role="alert">{error}</p>}
    {rows.length === 0 && <p className="lead">{kind === 'approved' ? 'Nothing approved yet.' : 'Nothing to review.'}</p>}
    <ul className="cards">
      {kind === 'claims' && data.claims.map(x => {
        const listing = listings.find(l => x.published ? l.slug === x.slug : same(l, x));
        const rivals = data.claims.filter(y => y.id !== x.id && same(x, y)).length;
        return <li className="card" key={x.id}>
          {listing?.confirmed && <span className="tag red">Already has a confirmed owner</span>}
          {rivals > 0 && <span className="tag red">{rivals === 1 ? 'Someone else has' : `${rivals} others have`} claimed this too</span>}
          <h3>{x.name}</h3><p>{x.category} · {x.area}</p>
          <p>{listing?.phone ? digits(listing.phone) === digits(x.person.phone) ? <span className="tag">Their number matches the listing</span>
            : <>The listing shows <a href={`tel:${listing.phone.replace(/ /g, '')}`}>{listing.phone}</a>. Call it to confirm this person.</> : 'The listing has no phone number. Visit or ask for proof before you approve.'}</p>
          {x.evidence && <p className="description">“{x.evidence}”</p>}
          <p>{roles[x.role]}{x.phone_checked ? ', number confirmed by code' : ', number not confirmed'}</p>
          <PersonContact person={x.person} message={`Hello ${x.person.name}, this is ChengetAi Market about your claim for ${x.name}.`}/>
          <div className="contact"><button className="button primary" disabled={busy} onClick={() => setOpen(x.id)}>Check and approve</button><button className="button" disabled={busy} onClick={() => reject(x, x.id, 'Why? The person will see this.')}>Reject</button></div>
          {form(x.id, x, listing, x)}
        </li>;
      })}
      {kind === 'suggestions' && data.suggestions.map(x => {
        const listing = listings.find(l => same(l, x));
        return <li className="card" key={x.profile}>
          {listing && <span className="tag gold">Already in the directory</span>}
          <h3>{x.name}</h3><p>{x.category} · {x.area}{x.landmark && ` · ${x.landmark}`}</p>
          {x.phone && <p>Business phone: <a href={`tel:${x.phone}`}>{x.phone}</a></p>}
          {x.description && <p className="description">{x.description}</p>}
          {x.from && <p>Sent by <a href={`tel:${x.from}`}>{x.from}</a> (private)</p>}
          <div className="contact"><button className="button primary" disabled={busy} onClick={() => setOpen(x.profile)}>Check and approve</button><button className="button" disabled={busy} onClick={() => reject(x, null, 'Why? The person will see this.')}>Reject</button></div>
          {form(x.profile, x, listing)}
        </li>;
      })}
      {kind === 'approved' && data.approved.map(x => <li className="card" key={x.profile}>
        {x.confirmed && <span className="tag">Confirmed by the owner</span>}
        <h3><a href={`/business/${x.slug}`}>{x.name}</a></h3><p>{x.category} · {x.area}{x.phone && ` · ${x.phone}`}</p>
        <div className="contact"><button className="button" disabled={busy} onClick={() => setOpen(x.profile)}>Edit</button><button className="button" disabled={busy} onClick={() => reject(x, null, `Take down ${x.name}? Its owner loses access. If it was in the original directory, the original details return. Reason:`)}>Take down</button></div>
        {form(x.profile, x, listings.find(l => l.slug === x.slug))}
      </li>)}
    </ul>
  </>;
}
