'use client';

import { placeName } from '../lib/areas';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { MapPin, Share2, ShieldCheck, ShoppingBag } from 'lucide-react';
import { errorText, market, MarketError, money, photoUrl, timeLeft, type ItemDetails, type Person } from '../lib/market';
import { remember, useMemory } from '../lib/memory';
import { siteUrl } from '../lib/site';
import Dialog from './dialog';
import PersonContact from './person-contact';
import { useSignIn } from './sign-in';

const states = { pending: 'Waiting for review', rejected: 'Not approved', sold: 'Sold', removed: 'Removed', published: 'Ended' };

export default function ItemView({ id, initial }: { id: string; initial: ItemDetails | null }) {
  const { userId, signedIn, dialog } = useSignIn();
  const { name } = useMemory();
  const [item, setItem] = useState(initial);
  const [loadedAt, setLoadedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [missing, setMissing] = useState(false);
  const [bid, setBid] = useState<number | null>(null);
  const [seller, setSeller] = useState<Person | null>(null);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setItem(await market<ItemDetails>('listing', { p_id: id }));
      setLoadedAt(Date.now());
      setNow(Date.now());
      setMissing(false);
    } catch (e) { if (e instanceof MarketError && e.status === 404) setMissing(true); }
  }, [id]);

  useEffect(() => { setSeller(null); load(); }, [load, userId]);

  const seconds = item?.open ? Math.max(0, (item.seconds_left ?? 0) - Math.floor((now - loadedAt) / 1000)) : 0;
  const live = Boolean(item?.open && item.sale_type === 'auction');
  // Bids by other people appear within ten seconds, faster near the end.
  useEffect(() => {
    if (!live) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const refresh = setInterval(() => { if (!document.hidden) load(); }, seconds < 120 ? 3000 : 10000);
    const onShow = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', onShow);
    return () => { clearInterval(tick); clearInterval(refresh); document.removeEventListener('visibilitychange', onShow); };
  }, [live, load, seconds < 120]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    setNotice('');
    try { await action(); await load(); return true; } catch (e) { setError(errorText(e)); await load(); return false; } finally { setBusy(false); }
  }

  if (missing) return <main className="market narrow">{dialog}<div className="empty"><ShoppingBag/><b>This item is not available</b><p>It may have been removed, or it is still waiting for review.</p>
    {!userId && <button className="button" onClick={() => signedIn(load)}>Sign in if it is yours</button>}</div></main>;
  if (!item) return <main className="market"><p role="status">Loading…</p></main>;

  const auction = item.sale_type === 'auction';
  const open = item.open && (!live || !loadedAt || seconds > 0);
  const price = item.current_bid ?? item.price;
  const chooseBid = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const amount = Number(new FormData(e.currentTarget).get('amount'));
    setError('');
    if (!(amount >= item.minimum_bid)) return setError(`Bid at least ${money(item.minimum_bid)}.`);
    signedIn(() => setBid(amount));
  };
  const placeBid = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const bidder = String(new FormData(e.currentTarget).get('name')).trim();
    remember.name(bidder);
    await run(() => market('bid', { p_id: id, p_amount: bid, p_name: bidder }));
    setBid(null);
  };
  const report = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const reason = String(new FormData(e.currentTarget).get('reason'));
    if (await run(() => market('report', { p_id: id, p_reason: reason }))) setNotice('Thank you. We will check this item.');
    setReporting(false);
  };
  const close = (sold: boolean) => { if (window.confirm(sold ? 'Mark this item as sold?' : 'Remove this item?')) run(() => market('close', { p_id: id, p_sold: sold })); };
  const showSeller = () => signedIn(() => { run(async () => setSeller(await market<Person>('contact', { p_id: id }))); });
  const won = auction && !open && item.is_leading && ['published', 'sold'].includes(item.status);

  return <main className="market">
    {dialog}
    <div className="item-page">
      <div className="gallery" tabIndex={item.photos.length > 1 ? 0 : undefined} role="group" aria-label="Photos">{item.photos.length ? item.photos.map((x, i) => <div className="item-photo" key={x}><img src={photoUrl(x)} alt={`${item.title}, photo ${i + 1} of ${item.photos.length}`}/></div>) : <div className="item-photo"><ShoppingBag/></div>}</div>
      <div>
        <h1>{item.title}</h1>
        <p className="card-place"><MapPin/> {placeName(item.area)}{item.landmark && `, ${item.landmark}`}</p>

        <div className="bid-box">
          <div className="now"><div><span>{!auction ? 'Price' : item.current_bid === null ? 'Starting price' : open ? 'Highest bid' : 'Final bid'}</span><br/><strong>{money(price)}</strong></div>
            <b>{!open ? states[item.status] : auction && loadedAt ? `${timeLeft(seconds)} left` : ''}</b></div>
          {item.review_note && <p className="bad">Reason: {item.review_note}</p>}
          {item.status === 'pending' && <p>We check every item before it goes live. {auction && 'The bidding time starts when it is approved.'}</p>}

          {auction && open && !item.is_seller && (item.is_leading ? <p className="good">You have the highest bid.</p> : <>
            {item.has_bid && <p className="bad">You have been outbid.</p>}
            <form onSubmit={chooseBid} noValidate><label className="money">US$<input key={item.minimum_bid} name="amount" type="number" inputMode="decimal" step="0.01" min={item.minimum_bid} max={1000000} defaultValue={item.minimum_bid.toFixed(2)} aria-label="Your bid in US dollars"/></label><button className="button primary" disabled={busy}>Place bid</button></form>
            <p>Bid {money(item.minimum_bid)} or more. A bid in the last two minutes adds two more minutes.</p></>)}

          {won && <p className="good">You won with {money(price)}. Contact the seller to pay and collect.</p>}
          {auction && !open && item.has_bid && !item.is_leading && <p>Your bid did not win.</p>}
          {!item.is_seller && (open || won) && (seller ? <PersonContact person={seller} message={won ? `Hello, I won "${item.title}" on ChengetAi Market with ${money(price)}. When can I collect it?` : `Hello, I am interested in "${item.title}" on ChengetAi Market.`}/>
            : <button className={auction && !won ? 'button' : 'button primary'} disabled={busy} onClick={showSeller}>{auction && !won ? 'Ask the seller a question' : 'Contact the seller'}</button>)}

          {item.is_seller && <>
            {item.winner && <><p className="good">Winning bid: {money(item.winner.amount)}</p><PersonContact person={item.winner} message={`Hello ${item.winner.name}, you won "${item.title}" on ChengetAi Market with ${money(item.winner.amount)}. When can we meet?`}/></>}
            {item.status === 'published' && auction && !open && !item.winner && <p>Bidding ended without a buyer. You can post the item again.</p>}
            <div className="share">
              {item.status === 'published' && <button className="button primary" disabled={busy} onClick={() => close(true)}>Mark as sold</button>}
              {item.winner && item.status === 'published' && <button className="button" disabled={busy} onClick={() => { if (window.confirm(`Move on from ${item.winner!.name} to the next highest bidder? This cannot be undone.`)) run(() => market('next_bidder', { p_id: id })); }}>They didn&apos;t buy: next bidder</button>}
              {['published', 'pending'].includes(item.status) && <button className="button" disabled={busy} onClick={() => close(false)}>Remove</button>}
            </div></>}
          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
        </div>

        {item.description && <p className="description">{item.description}</p>}
        <div className="card-details"><dl>
          {item.condition && <div><dt>Condition</dt><dd>{item.condition}</dd></div>}
          <div><dt>Category</dt><dd>{item.category}</dd></div>
          <div><dt>Seller</dt><dd>{item.seller_name}</dd></div>
        </dl></div>

        {item.bids.length > 0 && <><h2>Bids</h2><ul className="history">{item.bids.map(x => <li key={x.amount}><span>{x.you ? 'You' : `Bidder ${x.bidder}`}</span><b>{money(x.amount)}</b></li>)}</ul></>}

        <div className="notice"><ShieldCheck/><span>Meet in a public place and check the item before you pay. ChengetAi Market does not handle payments, delivery or refunds.</span></div>
        <div className="share">
          {open && <a className="button" href={`https://wa.me/?text=${encodeURIComponent(`${item.title}, ${money(price)}${auction ? ', open for bids' : ''}:\n${siteUrl}/marketplace/${id}`)}`} target="_blank" rel="noopener noreferrer"><Share2/> Share on WhatsApp</a>}
          {!item.is_seller && <button className="text-button" onClick={() => signedIn(() => setReporting(true))}>Report this item</button>}
        </div>
      </div>
    </div>

    {bid !== null && <Dialog title={`Bid ${money(bid)}?`} onClose={() => setBid(null)}>
      <p>Bid only if you mean to buy. If you win, the seller sees your name and phone number, and you pay them directly.</p>
      <form onSubmit={placeBid}><label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={name}/></label><br/><button className="button primary wide" disabled={busy}>{busy ? 'Please wait…' : `Yes, bid ${money(bid)}`}</button></form>
    </Dialog>}
    {reporting && <Dialog title="Report this item" onClose={() => setReporting(false)}>
      <form onSubmit={report}><label>What is wrong?<textarea name="reason" rows={3} required minLength={3} maxLength={500}/></label><br/><button className="button primary wide" disabled={busy}>Send report</button></form>
    </Dialog>}
  </main>;
}
