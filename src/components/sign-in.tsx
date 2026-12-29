'use client';

import { FormEvent, ReactNode, useState, useSyncExternalStore } from 'react';
import { errorText, sendCode, sessionUserId, subscribeSession, verifyCode } from '../lib/market';
import Dialog from './dialog';

// Accepts 077…, 77…, 263… and +263….
function international(input: string) {
  const digits = input.replace(/\D/g, '').replace(/^00/, '');
  if (input.trim().startsWith('+') || /^0{2}/.test(input.trim())) return `+${digits}`;
  if (/^0?7\d{8}$/.test(digits)) return `+263${digits.replace(/^0/, '')}`;
  return `+${digits}`;
}

function SignIn({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    const code = String(new FormData(e.currentTarget).get('code') ?? '').trim();
    const number = international(phone);
    setError('');
    if (!/^\+[1-9]\d{7,14}$/.test(number)) return setError('Enter a full phone number, for example 0771234567.');
    setBusy(true);
    try {
      if (sent) { await verifyCode(sent, code); onDone(); }
      else { await sendCode(number); setSent(number); }
    } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }

  return <Dialog title="Sign in" onClose={onClose}>
    <p>{sent ? `Enter the code we sent by SMS to ${sent}.` : 'We send a code to your phone. No password needed.'}</p>
    <form onSubmit={submit}>
      {sent ? <label>Code<input key="code" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} autoFocus/></label>
        : <label>Phone number<input key="phone" type="tel" autoComplete="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="0771234567"/></label>}
      {!sent && <p className="lead">Your number stays private until you sell something, win a bid or contact someone.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary wide" disabled={busy}>{busy ? 'Please wait…' : sent ? 'Sign in' : 'Send code'}</button>
      {sent && <button type="button" className="text-button" onClick={() => { setSent(''); setError(''); }}>Use a different number</button>}
    </form>
  </Dialog>;
}

// Runs an action straight away, or after the person has signed in.
export function useSignIn(): { userId: string | null; signedIn: (action: () => void) => void; dialog: ReactNode } {
  const userId = useSyncExternalStore(subscribeSession, sessionUserId, () => null);
  const [waiting, setWaiting] = useState<(() => void) | null>(null);
  return {
    userId,
    signedIn: action => userId ? action() : setWaiting(() => action),
    dialog: waiting && <SignIn onClose={() => setWaiting(null)} onDone={() => { setWaiting(null); waiting(); }}/>,
  };
}
