'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus } from 'lucide-react';
import { errorText, market, money, photoUrl, type ManagedShop, type Product, type ShopOrder } from '../lib/market';
import Dialog from './dialog';
import OrderSummary from './order-summary';
import PersonContact from './person-contact';
import PhotoField from './photo-field';
import { useSignIn } from './sign-in';

type Tab = 'orders' | 'products' | 'page';
const next = { new: ['accepted', 'Accept order'], accepted: ['ready', 'Mark as ready'], ready: ['completed', 'Mark as completed'] } as const;
const replies = {
  new: 'we have your order', accepted: 'we have accepted your order', ready: 'your order is ready', completed: 'thank you for your order', cancelled: 'we are sorry, we cannot complete your order',
};

export default function ManageShop({ slug }: { slug: string }) {
  const { userId, signedIn, dialog } = useSignIn();
  const [shop, setShop] = useState<ManagedShop | null>(null);
  const [tab, setTab] = useState<Tab>('orders');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(() => market<ManagedShop>('manage', { p_slug: slug }, 'shop').then(x => { setShop(x); return x; }), [slug]);
  useEffect(() => {
    setShop(null);
    setError('');
    if (!userId) return;
    let stale = false;
    load().then(x => { if (!stale) setCover(x.cover); }, e => { if (!stale) setError(errorText(e)); });
    // New orders appear by themselves while the page is open.
    const timer = setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 30_000);
    return () => { stale = true; clearInterval(timer); };
  }, [userId, load]);

  async function run(action: () => Promise<unknown>, done = '') {
    setBusy(true);
    setError('');
    setNotice('');
    let worked = true;
    try { await action(); setNotice(done); } catch (e) { setError(errorText(e)); worked = false; }
    await load().catch(() => {});
    setBusy(false);
    return worked;
  }
  const move = (x: ShopOrder, status: string) => { if (status !== 'cancelled' || window.confirm(`Cancel order ${x.number}? Tell the customer too.`)) run(() => market('set_status', { p_id: x.id, p_status: status }, 'shop')); };
  const edit = (x: Product | 'new') => { setError(''); setNotice(''); setPhoto(x === 'new' ? null : x.photo); setEditing(x); };
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (field: string) => String(form.get(field) ?? '').trim();
    if (await run(() => market('save', { p_slug: slug, p_id: editing === 'new' ? null : editing!.id, p_name: value('name'), p_description: value('description'), p_price: Number(value('price')), p_photo: photo, p_available: form.has('available') }, 'shop'), 'Saved.')) setEditing(null);
  };
  const remove = async (x: Product) => { if (window.confirm(`Delete ${x.name}?`) && await run(() => market('delete', { p_slug: slug, p_id: x.id }, 'shop'), 'Deleted.')) setEditing(null); };
  const settings = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const delivers = new FormData(e.currentTarget).has('delivers');
    run(() => market('settings', { p_slug: slug, p_delivers: delivers, p_cover: cover }, 'shop'), 'Saved.');
  };

  const back = <Link className="text-button" href="/marketplace/mine"><ArrowLeft/> My items</Link>;
  if (!userId) return <main className="market narrow">{dialog}<h1>Manage your business</h1><p className="lead">Sign in with the number you used to claim it.</p><button className="button primary" onClick={() => signedIn(() => {})}>Sign in</button></main>;
  if (!shop) return <main className="market narrow">{back}{error ? <p className="error" role="alert">{error}</p> : <p role="status">Loading…</p>}</main>;

  const waiting = shop.orders.filter(x => x.status === 'new').length;
  const product = editing === 'new' ? null : editing;
  return <main className="market narrow">
    {back}
    <h1>{shop.name}</h1>
    <p className="lead"><Link href={`/business/${slug}`}>See your public page</Link></p>
    <div className="tabs shown" role="group" aria-label="Show">
      <button aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>Orders{waiting > 0 && <span className="badge">{waiting}</span>}</button>
      <button aria-pressed={tab === 'products'} onClick={() => setTab('products')}>Products</button>
      <button aria-pressed={tab === 'page'} onClick={() => setTab('page')}>Page</button>
    </div>
    {error && !editing && <p className="error" role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}

    {tab === 'orders' && (shop.orders.length ? <ul className="cards">{shop.orders.map(x => <li className="card" key={x.id}>
      <OrderSummary order={x}/>
      <PersonContact person={x} message={`Hello ${x.name}, ${replies[x.status]} (order ${x.number}, ${money(x.total)}). ${shop.name}`}/>
      {x.status in next && <div className="contact">
        <button className="button primary" disabled={busy} onClick={() => move(x, next[x.status as keyof typeof next][0])}>{next[x.status as keyof typeof next][1]}</button>
        <button className="text-button" disabled={busy} onClick={() => move(x, 'cancelled')}>Cancel order</button></div>}
    </li>)}</ul> : <div className="empty"><b>No orders yet</b><p>{shop.products.length ? 'Share your page so customers can order.' : 'Add your products first, then share your page.'}</p>{!shop.products.length && <button className="button primary" onClick={() => setTab('products')}>Add products</button>}</div>)}

    {tab === 'products' && <>
      <button className="button primary" onClick={() => edit('new')}><Plus/> Add a product</button>
      <ul className="products">{shop.products.map(x => <li key={x.id}>
        {x.photo && <img src={photoUrl(x.photo, true)} alt="" loading="lazy" width={72} height={72}/>}
        <div><b>{x.name}</b>{!x.available && <p>Hidden from customers</p>}<strong>{money(x.price)}</strong></div>
        <button className="button" aria-label={`Edit ${x.name}`} onClick={() => edit(x)}>Edit</button>
      </li>)}</ul>
    </>}

    {tab === 'page' && <form className="form" onSubmit={settings}>
      <PhotoField label="Photo at the top of your page" value={cover} onChange={setCover}/>
      <label className="check"><input type="checkbox" name="delivers" defaultChecked={shop.delivers}/> <span>We deliver. Customers can then choose delivery and give an address.</span></label>
      <button className="button primary wide" disabled={busy}>Save changes</button>
      <p className="lead">Change your phone, hours and description with Edit details under <Link href="/marketplace/mine">My items</Link>.</p>
    </form>}

    {editing && <Dialog title={product ? 'Edit product' : 'Add a product'} onClose={() => setEditing(null)}>
      <form onSubmit={save}>
        <PhotoField label="Photo (optional)" value={photo} onChange={setPhoto}/>
        <label>Name<input name="name" required minLength={2} maxLength={90} defaultValue={product?.name} placeholder="e.g. Office desk, 120 cm"/></label>
        <label>Price in US$<input name="price" type="number" inputMode="decimal" step="0.01" min="0.01" max="1000000" required defaultValue={product?.price}/></label>
        <label>Description (optional)<textarea name="description" rows={3} maxLength={500} defaultValue={product?.description}/></label>
        <label className="check"><input type="checkbox" name="available" defaultChecked={product?.available ?? true}/> <span>Customers can order this now</span></label>
        {error && <p className="error" role="alert">{error}</p>}<br/>
        <button className="button primary wide" disabled={busy}>{busy ? 'Please wait…' : 'Save product'}</button>
        {product && <button type="button" className="text-button" disabled={busy} onClick={() => remove(product)}>Delete this product</button>}
      </form>
    </Dialog>}
  </main>;
}
