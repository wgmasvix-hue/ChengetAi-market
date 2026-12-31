'use client';

import AreaOptions from './area-options';
import { areas } from '../lib/areas';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, X } from 'lucide-react';
import { useSignIn } from './sign-in';
import { errorText, market, marketCategories, serviceCategories, uploadPhoto } from '../lib/market';
import { categoryFromSlug } from '../lib/market-categories';
import { remember, useMemory } from '../lib/memory';

type Photo = { file: File; preview: string; path?: string };

export default function SellForm() {
  const router = useRouter();
  const memory = useMemory();
  const { signedIn, dialog } = useSignIn();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [category, setCategory] = useState('');
  // Category tiles open this form with the type already chosen.
  useEffect(() => { setCategory(categoryFromSlug(new URLSearchParams(window.location.search).get('type')) ?? ''); }, []);
  const [bidding, setBidding] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach(URL.revokeObjectURL), []);

  const service = serviceCategories.includes(category);
  const auction = bidding && !service;

  function addPhotos(files: FileList | null) {
    const added = [...files ?? []].slice(0, 5 - photos.length).map(file => ({ file, preview: URL.createObjectURL(file) }));
    previews.current.push(...added.map(x => x.preview));
    setPhotos([...photos, ...added]);
  }

  async function post(form: FormData) {
    const value = (field: string) => String(form.get(field) ?? '').trim();
    setError('');
    try {
      const paths: string[] = [];
      for (const [i, photo] of photos.entries()) {
        setBusy(`Uploading photo ${i + 1} of ${photos.length}…`);
        // Keep finished uploads, so a retry on a weak connection continues.
        photo.path ??= await uploadPhoto(photo.file);
        paths.push(photo.path);
      }
      setBusy('Posting…');
      const id = await market<string>('create', {
        p_title: value('title'), p_listing_type: service ? 'service' : 'product', p_category: category, p_description: value('description'),
        p_sale_type: auction ? 'auction' : 'fixed', p_price: Number(value('price')), p_days: auction ? Number(value('days')) : 30,
        p_area: value('area'), p_landmark: value('landmark'), p_condition: value('condition').replace('Does not apply', ''), p_seller_name: value('name'), p_photos: paths,
      });
      remember.name(value('name'));
      router.push(`/marketplace/${id}`);
    } catch (e) { setError(errorText(e)); setBusy(''); }
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    signedIn(() => { post(form); });
  };

  return <main className="market narrow">
    {dialog}
    <h1>Sell something</h1>
    <p className="lead">Free. We check each item before it goes live. Buyers pay you directly.</p>
    <form className="form" onSubmit={submit}>
      <fieldset><legend>Photos (up to 5)</legend><div className="photos">
        {photos.map((x, i) => <div key={x.preview}><img src={x.preview} alt={`Photo ${i + 1}`}/><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos(photos.filter(y => y !== x))}><X/></button></div>)}
        {photos.length < 5 && <label><Camera/> Add<input className="hidden-input" type="file" accept="image/*" multiple onChange={e => { addPhotos(e.target.files); e.target.value = ''; }}/></label>}
      </div></fieldset>
      <label>What are you selling?<input name="title" required minLength={4} maxLength={90} placeholder="e.g. 4 plastic garden chairs"/></label>
      <label>Category<select required value={category} onChange={e => setCategory(e.target.value)}><option value="" disabled>Choose one</option>{marketCategories.map(x => <option key={x}>{x}</option>)}</select></label>
      {!service && <fieldset><legend>How do you want to sell?</legend><div className="choices">
        <button type="button" aria-pressed={!bidding} onClick={() => setBidding(false)}>Fixed price<small>First buyer gets it</small></button>
        <button type="button" aria-pressed={bidding} onClick={() => setBidding(true)}>Let people bid<small>Highest bid wins</small></button>
      </div></fieldset>}
      <label>{auction ? 'Lowest price you will accept' : service ? 'Price from' : 'Price'}<div className="money">US$<input name="price" type="number" inputMode="decimal" step="0.01" min="0.01" max="1000000" required/></div>
        {auction && <small>Bidding starts here, and you should sell to the highest bidder.</small>}</label>
      {auction && <label>Bidding stays open for<select name="days" defaultValue="3"><option value="1">1 day</option><option value="3">3 days</option><option value="7">7 days</option></select></label>}
      <label>Area<select name="area" required defaultValue={areas.includes(memory.area) ? memory.area : ''} key={memory.area}><option value="" disabled>Choose one</option><AreaOptions/></select></label>
      <label>Your name<input name="name" key={memory.name} autoComplete="name" required minLength={2} maxLength={120} defaultValue={memory.name}/><small>Shown on the item. Signed-in buyers can ask to see your phone number.</small></label>
      <details><summary>Add more details (optional)</summary><div className="form">
        {!service && <label>Condition<select name="condition" defaultValue=""><option value="">Choose one</option><option>New</option><option>Used, good</option><option>Used, has faults</option><option>Does not apply</option></select></label>}
        <label>Description<textarea name="description" rows={4} maxLength={2000} placeholder="Size, quantity, age, and any faults"/></label>
        <label>Landmark (optional)<input name="landmark" maxLength={180} placeholder="Nearby shop, school or road"/></label>
      </div></details>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary wide" disabled={Boolean(busy)}>{busy || 'Post for review'}</button>
    </form>
  </main>;
}
