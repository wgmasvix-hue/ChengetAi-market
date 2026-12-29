'use client';

import { FormEvent, ReactNode, useState } from 'react';
import { MessageCircle, ShieldCheck } from 'lucide-react';
import { remember, useMemory } from '../lib/memory';
import { teamWhatsappHref } from '../lib/phone';
import Dialog from './dialog';

type Props = {
  title: string;
  intro: string;
  notice: string;
  // Lines of the WhatsApp message; empty ones are left out.
  message: (value: (field: string) => string) => string[];
  onClose: () => void;
  children: ReactNode;
};

export default function WhatsappForm({ title, intro, notice, message, onClose, children }: Props) {
  const [link, setLink] = useState('');
  const { name } = useMemory();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (field: string) => String(form.get(field) ?? '').trim();
    const href = teamWhatsappHref(message(value).filter(Boolean).join('\n'));
    remember.name(value('name'));
    setLink(href);
    window.open(href, '_blank', 'noopener,noreferrer');
  }

  return <Dialog title={title} onClose={onClose}>
    <p>{intro} We will open WhatsApp with your details filled in. Nothing is sent until you press send there.</p>
    <form onSubmit={submit} onChange={() => setLink('')}>
      {children}
      <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={name} placeholder="Full name"/></label>
      <div className="notice"><ShieldCheck/> {notice}</div>
      <button className="button primary wide" type="submit"><MessageCircle/> Continue on WhatsApp</button>
    </form>
    {link && <p role="status">Press send in WhatsApp to finish. If it did not open, <a href={link} target="_blank" rel="noopener noreferrer">open WhatsApp here</a>.</p>}
  </Dialog>;
}
