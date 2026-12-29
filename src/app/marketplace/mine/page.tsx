'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ItemCard from '../../../components/item-card';
import { useSignIn } from '../../../components/sign-in';
import { errorText, market, signOut, type MyBusiness, type MyItems } from '../../../lib/market';

const tag = (text: string, tone = '') => <span className={`tag ${tone}`}>{text}</span>;

function sellingTag(x: MyItems['selling'][number]) {
  if (x.status === 'pending') return tag('Waiting for review', 'gold');
  if (x.status === 'rejected') return tag('Not approved', 'red');
  if (x.status === 'sold') return tag('Sold');
  if (x.open) return tag('Live');
  return x.current_bid === null ? tag('Ended', 'red') : tag('Ended: contact the winner', 'gold');
}

function biddingTag(x: MyItems['bidding'][number]) {
  if (x.open) return x.is_leading ? tag('Highest bid') : tag('Outbid', 'red');
  return x.is_leading ? tag('You won', 'gold') : tag('Did not win', 'red');
}

function businessTag(x: MyBusiness) {
  if (x.status === 'pending') return tag('Waiting for review', 'gold');
  if (x.status === 'approved' || x.status === 'published') return x.slug ? tag('Approved') : tag('Taken down', 'red');
  return x.status === 'archived' ? tag('Closed') : tag('Not approved', 'red');
}

export default function MinePage() {
  const { userId, signedIn, dialog } = useSignIn();
  const [mine, setMine] = useState<MyItems | null>(null);
  const [businesses, setBusinesses] = useState<MyBusiness[]>([]);
  const [session, setSession] = useState<{ phone: string; is_moderator: boolean } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    setMine(null);
    setSession(null);
    setBusinesses([]);
    if (userId) Promise.all([market<MyItems>('mine'), market<{ phone: string; is_moderator: boolean }>('session'), market<MyBusiness[]>('mine', {}, 'directory')])
      .then(([a, b, c]) => { if (!stale) { setMine(a); setSession(b); setBusinesses(c); setError(''); } }, e => { if (!stale) setError(errorText(e)); });
    return () => { stale = true; };
  }, [userId]);

  if (!userId) return <main className="market narrow">{dialog}<h1>My items</h1><p className="lead">Sign in to see what you are selling and bidding on.</p><button className="button primary" onClick={() => signedIn(() => {})}>Sign in</button></main>;
  return <main className="market">
    <h1>My items</h1>
    {error && <p className="error" role="alert">{error}</p>}
    {!mine && !error && <p role="status">Loading…</p>}
    {mine && <>
      <h2>Bidding</h2>
      {mine.bidding.length ? <ul className="items">{mine.bidding.map(x => <ItemCard key={x.id} item={x} tag={biddingTag(x)}/>)}</ul> : <p className="lead">You have not bid on anything yet.</p>}
      <h2>Selling</h2>
      {mine.selling.length ? <ul className="items">{mine.selling.map(x => <ItemCard key={x.id} item={x} tag={sellingTag(x)}/>)}</ul> : <p className="lead">You are not selling anything yet.</p>}
      <Link className="button primary" href="/marketplace/sell">Sell something</Link>
      {businesses.length > 0 && <><h2>Businesses</h2><ul className="cards">{businesses.map((x, i) => <li className="card" key={i}>
        {businessTag(x)}<h3>{x.slug ? <Link href={`/business/${x.slug}`}>{x.name}</Link> : x.name}</h3>
        <p>{x.kind === 'claim' ? 'Your claim' : 'Your suggestion'}{x.note && `: ${x.note}`}</p></li>)}</ul></>}
      <p className="lead">We do not send alerts yet, so check here to see if you were outbid or won.</p>
    </>}
    <div className="share">{session?.is_moderator && <Link className="button" href="/marketplace/review">Review requests</Link>}
      <button className="text-button" onClick={signOut}>Sign out{session && ` (${session.phone})`}</button></div>
  </main>;
}
