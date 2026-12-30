'use client';

import { useCallback, useEffect, useState } from 'react';
import BusinessReviewList, { type BusinessReview } from '../../../../components/business-review';
import { useSignIn } from '../../../../components/sign-in';
import { errorText, market, money, photoUrl, type ReviewItem } from '../../../../lib/market';

const tabs = { claims: 'Claims', suggestions: 'New businesses', items: 'Items for sale', approved: 'Approved businesses' };
type Tab = keyof typeof tabs;

export default function ReviewPage() {
  const { userId, signedIn, dialog } = useSignIn();
  const [chosen, setTab] = useState<Tab | null>(null);
  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [directory, setDirectory] = useState<BusinessReview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const [nextItems, nextDirectory] = await Promise.all([market<ReviewItem[]>('review'), market<BusinessReview>('review', {}, 'directory')]);
      setItems(nextItems);
      setDirectory(nextDirectory);
      setError('');
    } catch (e) { setItems(null); setDirectory(null); setError(errorText(e)); }
  }, []);
  useEffect(() => { if (userId) load(); else { setItems(null); setDirectory(null); } }, [userId, load]);

  async function decide(id: string, approve: boolean) {
    const note = approve ? '' : window.prompt('Why? The seller will see this.');
    if (note === null) return;
    setBusy(true);
    try { await market('moderate', { p_id: id, p_approve: approve, p_note: note }); await load(); } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }

  const count = (x: Tab) => (x === 'items' ? items : directory?.[x])?.length ?? 0;
  // Opens on whatever is waiting.
  const tab = chosen ?? (['claims', 'suggestions', 'items'] as Tab[]).find(count) ?? 'claims';

  return <main className="market narrow">
    {dialog}
    <h1>Review</h1>
    {!userId && <button className="button primary" onClick={() => signedIn(() => {})}>Sign in</button>}
    {userId && error && <><p className="error" role="alert">{error}</p><button className="button" onClick={load}>Try again</button></>}
    {items && directory && <>
      <div className="chips" role="group" aria-label="Show">{(Object.keys(tabs) as Tab[]).map(x => <button key={x} aria-pressed={tab === x} onClick={() => setTab(x)}>{tabs[x]} ({count(x)})</button>)}</div>
      <br/>
      {tab !== 'items' ? <BusinessReviewList data={directory} kind={tab} onChange={load}/> : <>
        {items.length === 0 && <p className="lead">Nothing to review.</p>}
        <ul className="cards">{items.map(x => <li className="card" key={x.id}>
          {x.reports.length > 0 && <><span className="tag red">Reported</span>{x.reports.map((r, i) => <p key={i}>“{r}”</p>)}</>}
          <h3>{x.title}</h3>
          <p>{x.sale_type === 'auction' ? `Bidding from ${money(x.price)} for ${x.duration_days} days` : money(x.price)} · {x.category} · {x.area}</p>
          <p>{x.seller_name}, {x.seller_phone}</p>
          <p className="description">{x.description}</p>
          <div className="photos">{x.photos.map(p => <a key={p} href={photoUrl(p)} target="_blank" rel="noopener noreferrer"><img src={photoUrl(p, true)} alt="Open photo"/></a>)}</div>
          <div className="contact"><button className="button primary" disabled={busy} onClick={() => decide(x.id, true)}>{x.status === 'pending' ? 'Approve' : 'Keep it live'}</button><button className="button" disabled={busy} onClick={() => decide(x.id, false)}>Reject</button></div>
        </li>)}</ul></>}
    </>}
  </main>;
}
