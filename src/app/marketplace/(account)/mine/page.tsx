'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import ItemCard from '../../../../components/item-card';
import ManagedBusinessCard from '../../../../components/managed-business';
import MyOrders from '../../../../components/my-orders';
import { useSignIn } from '../../../../components/sign-in';
import { errorText, market, signOut, type ManagedBusiness, type MyBusiness, type MyItems } from '../../../../lib/market';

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
  const [managed, setManaged] = useState<ManagedBusiness[]>([]);
  const [orders, setOrders] = useState<Record<string, number>>({});
  const loadManaged = useCallback(() => market<ManagedBusiness[]>('managed', {}, 'directory').then(setManaged, () => {}), []);
  const [session, setSession] = useState<{ phone: string; is_moderator: boolean } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    setMine(null);
    setSession(null);
    setBusinesses([]);
    setManaged([]);
    setOrders({});
    if (userId) loadManaged();
    if (userId) market<Record<string, number>>('new_orders', {}, 'shop').then(x => { if (!stale) setOrders(x); }, () => {});
    if (userId) Promise.all([market<MyItems>('mine'), market<{ phone: string; is_moderator: boolean }>('session'), market<MyBusiness[]>('mine', {}, 'directory')])
      .then(([a, b, c]) => { if (!stale) { setMine(a); setSession(b); setBusinesses(c); setError(''); } }, e => { if (!stale) setError(errorText(e)); });
    return () => { stale = true; };
  }, [userId, loadManaged]);

  // An approved claim is already shown under Your businesses.
  const requests = businesses.filter(x => !managed.some(m => m.slug === x.slug));

  if (!userId) return <main className="market narrow">{dialog}<h1>My items</h1><p className="lead">Sign in to see your businesses, orders, items and bids.</p><button className="button primary" onClick={() => signedIn(() => {})}>Sign in</button></main>;
  return <main className="market">
    <h1>My items</h1>
    {error && <p className="error" role="alert">{error}</p>}
    {!mine && !error && <p role="status">Loading…</p>}
    {mine && <>
      {managed.length > 0 && <><h2>Your businesses</h2><ul className="cards">{managed.map(x => <ManagedBusinessCard key={x.slug} business={x} orders={orders[x.slug] ?? 0} onChange={loadManaged}/>)}</ul></>}
      <MyOrders/>
      <h2>Bidding</h2>
      {mine.bidding.length ? <ul className="items">{mine.bidding.map(x => <ItemCard key={x.id} item={x} tag={biddingTag(x)}/>)}</ul> : <p className="lead">You have not bid on anything yet.</p>}
      <h2>Selling</h2>
      {mine.selling.length ? <ul className="items">{mine.selling.map(x => <ItemCard key={x.id} item={x} tag={sellingTag(x)}/>)}</ul> : <p className="lead">You are not selling anything yet.</p>}
      <Link className="button primary" href="/marketplace/sell">Sell something</Link>
      {requests.length > 0 && <><h2>Business requests</h2><ul className="cards">{requests.map((x, i) => <li className="card" key={i}>
        {businessTag(x)}<h3>{x.slug ? <Link href={`/business/${x.slug}`}>{x.name}</Link> : x.name}</h3>
        <p>{x.kind === 'claim' ? 'Your claim' : 'Your suggestion'}{x.note && `: ${x.note}`}</p></li>)}</ul></>}
      <p className="lead">A number appears on My items when you are outbid, win or get an order. We do not send messages, so open the app to check.</p>
    </>}
    <div className="share">{session?.is_moderator && <Link className="button" href="/marketplace/review">Review requests</Link>}
      <button className="text-button" onClick={signOut}>Sign out{session && ` (${session.phone})`}</button></div>
  </main>;
}
