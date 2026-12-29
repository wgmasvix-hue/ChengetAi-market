'use client';

import { MessageCircle, Phone } from 'lucide-react';
import { remember } from '../lib/memory';
import { telHref, whatsappHref } from '../lib/phone';

export default function ContactButtons({ name, phone, about }: { name: string; phone: string; about?: string }) {
  const whatsapp = whatsappHref(phone, name, about);
  const contacted = () => remember.contacted(name);
  return <div className="contact">
    <a className="button primary" href={telHref(phone)} onClick={contacted} aria-label={`Call ${name} on ${phone}`}><Phone/> Call</a>
    {whatsapp && <a className="button" href={whatsapp} onClick={contacted} target="_blank" rel="noopener noreferrer" aria-label={`Message ${name} on WhatsApp`}><MessageCircle/> WhatsApp</a>}
    <span>{phone}</span>
  </div>;
}
