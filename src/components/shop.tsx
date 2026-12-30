'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus } from 'lucide-react';
import { errorText, market, money, photoUrl, type ShopPage } from '../lib/market';
import { remember, useMemory } from '../lib/memory';
import Dialog from './dialog';
import { useSignIn } from './sign-in';

const cents = (n: number) => Math.round(n * 100);

// Products and ordering on a business page. Shows nothing until the owner has
// added products.
export default function Shop({ slug, name }: { slug: string; name: string }) {
  const { signedIn, dialog } = useSignIn();
  const memory = useMemory();
  const [shop, setShop] = useState<ShopPage | null>(null);
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [ordering, setOrdering] = useState(false);
  const [delivery, setDelivery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<number | null>(null);

  const load = useCallback(() => market<ShopPage | null>('page', { p_slug: slug }, 'shop').then(setShop, () => {}), [slug]);
  useEffect(() => { load(); }, [load]);
  if (!shop || !(shop.cover || shop.products.length)) return null;

  const lines = shop.products.filter(x => basket[x.id]).map(x => ({ ...x, quantity: basket[x.id] }));
  const total = lines.reduce((sum, x) => sum + cents(x.price) * x.quantity, 0) / 100;
  const count = lines.reduce((sum, x) => sum + x.quantity, 0);
  const set = (id: string, quantity: number) => { setSent(null); setBasket({ ...basket, [id]: Math.max(0, Math.min(999, quantity)) }); };

  async function place(form: FormData) {
    const value = (field: string) => String(form.get(field) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      const number = await market<number>('order', { p_slug: slug, p_items: lines.map(x => ({ id: x.id, quantity: x.quantity })), p_total: total, p_name: value('name'), p_delivery: delivery, p_address: value('address'), p_note: value('note') }, 'shop');
      remember.name(value('name'));
      setSent(number);
      setBasket({});
      setOrdering(false);
    } catch (e) { setError(errorText(e)); load(); }
    setBusy(false);
  }
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = new FormData(e.currentTarget); signedIn(() => { place(form); }); };

  return <>
    {shop.cover && <img className="cover" src={photoUrl(shop.cover)} alt={`Photo of ${name}`}/>}
    {shop.products.length > 0 && <>
      <h2>Order from {name}</h2>
      <ul className="products">{shop.products.map(x => <li key={x.id}>
        {x.photo && <img src={photoUrl(x.photo, true)} alt="" loading="lazy" width={72} height={72}/>}
        <div><b>{x.name}</b>{x.description && <p>{x.description}</p>}<strong>{money(x.price)}</strong></div>
        {basket[x.id] ? <div className="quantity"><button className="icon-button" aria-label={`One less ${x.name}`} onClick={() => set(x.id, basket[x.id] - 1)}><Minus/></button><span role="status" aria-label={`${basket[x.id]} ${x.name}`}>{basket[x.id]}</span><button className="icon-button" aria-label={`One more ${x.name}`} onClick={() => set(x.id, basket[x.id] + 1)}><Plus/></button></div>
          : <button className="button" aria-label={`Add ${x.name}`} onClick={() => set(x.id, 1)}>Add</button>}
      </li>)}</ul>
      {count > 0 && <button className="button primary wide order-bar" onClick={() => { setError(''); setOrdering(true); }}>Order {count} {count === 1 ? 'item' : 'items'}, {money(total)}</button>}
      {sent !== null && <div className="notice" role="status"><span><b>Order {sent} sent.</b> {name} will confirm it. Follow it under <Link href="/marketplace/mine">My items</Link>.</span></div>}
    </>}
    {ordering && lines.length > 0 && <Dialog title="Your order" onClose={() => setOrdering(false)}>
      <ul className="history">{lines.map(x => <li key={x.id}><span>{x.quantity} × {x.name}</span><b>{money(cents(x.price) * x.quantity / 100)}</b></li>)}<li><b>Total</b><b>{money(total)}</b></li></ul>
      <form onSubmit={submit}>
        {shop.delivers && <label>How do you want it?<select value={delivery ? 'delivery' : 'collect'} onChange={e => setDelivery(e.target.value === 'delivery')}><option value="collect">I will collect it</option><option value="delivery">Deliver it to me</option></select></label>}
        {delivery && <label>Delivery address<input name="address" autoComplete="street-address" required minLength={5} maxLength={300}/></label>}
        <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={memory.name}/></label>
        <label>Note (optional)<textarea name="note" rows={2} maxLength={500} placeholder="Size, colour or when you need it"/></label>
        <p className="lead">The business sees your name and phone number. You pay them directly{delivery ? '; ask about the delivery fee' : ''}.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary wide" disabled={busy}>{busy ? 'Sending…' : 'Send order'}</button>
      </form>
    </Dialog>}
    {dialog}
  </>;
}
