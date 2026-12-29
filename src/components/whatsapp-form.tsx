'use client';

import { FormEvent, ReactNode, useState } from 'react';
import { MessageCircle, ShieldCheck, X } from 'lucide-react';
import { teamWhatsappHref } from '../lib/phone';

export const areas = ['Showground', 'Mungate', 'Mverechena', 'Other Domboshava'];

type Props = {
  eyebrow: string;
  title: string;
  intro: string;
  notice: string;
  // Lines of the WhatsApp message; empty ones are left out.
  message: (value: (field: string) => string) => string[];
  onClose: () => void;
  children: ReactNode;
};

export default function WhatsappForm({ eyebrow, title, intro, notice, message, onClose, children }: Props) {
  const [link, setLink] = useState('');

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const href = teamWhatsappHref(message(field => String(form.get(field) ?? '').trim()).filter(Boolean).join('\n'));
    setLink(href);
    window.open(href, '_blank', 'noopener,noreferrer');
  }

  return <div className="backdrop" onClick={onClose}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="whatsapp-form-title" onClick={e => e.stopPropagation()}>
    <button className="close" onClick={onClose} aria-label="Close"><X/></button>
    <label className="eyebrow">{eyebrow}</label>
    <h2 id="whatsapp-form-title">{title}</h2>
    <p>{intro} We will open WhatsApp with your details filled in. Nothing is sent until you press send there.</p>
    <form onSubmit={submit} onChange={() => setLink('')}>
      {children}
      <div className="notice"><ShieldCheck/> {notice}</div>
      <button className="submit" type="submit">Continue on WhatsApp <MessageCircle/></button>
    </form>
    {link && <p role="status">Press send in WhatsApp to finish. If it did not open, <a href={link} target="_blank" rel="noopener noreferrer">open WhatsApp here</a>.</p>}
  </div></div>;
}
