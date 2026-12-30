'use client';

import { useState } from 'react';
import { Camera, X } from 'lucide-react';
import { errorText, photoUrl, uploadPhoto } from '../lib/market';

// One photo, uploaded as soon as it is chosen.
export default function PhotoField({ label, value, onChange }: { label: string; value: string | null; onChange: (path: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function choose(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    try { onChange(await uploadPhoto(file)); } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }
  return <fieldset className="photo-field"><legend>{label}</legend><div className="photos">
    {value ? <div><img src={photoUrl(value, true)} alt="Chosen photo"/><button type="button" aria-label="Remove photo" onClick={() => onChange(null)}><X/></button></div>
      : <label><Camera/> {busy ? 'Uploading…' : 'Add'}<input className="hidden-input" type="file" accept="image/*" disabled={busy} onChange={e => { choose(e.target.files?.[0]); e.target.value = ''; }}/></label>}
  </div>{error && <p className="error" role="alert">{error}</p>}</fieldset>;
}
