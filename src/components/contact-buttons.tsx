'use client';

import { MessageCircle, Phone } from 'lucide-react';
import { remember } from '../lib/memory';
import { telHref, whatsappTo } from '../lib/phone';
import { useLanguage } from '../lib/language';

export default function ContactButtons({ name, phone, about }: { name: string; phone: string; about?: string }) {
  const { t } = useLanguage();
  const whatsapp = whatsappTo(phone, [t('Hello, I found {name} on ChengetAi Market.', { name }), about && t('I am asking about this deal: {deal}', { deal: about })].filter(Boolean).join(' '));
  const contacted = () => remember.contacted(name);
  return <div className="contact">
    <a className="button primary" href={telHref(phone)} onClick={contacted} aria-label={t('Call {name} on {phone}', { name, phone })}><Phone/> {t('Call')}</a>
    {whatsapp && <a className="button" href={whatsapp} onClick={contacted} target="_blank" rel="noopener noreferrer" aria-label={t('Message {name} on WhatsApp', { name })}><MessageCircle/> WhatsApp</a>}
    <span>{phone}</span>
  </div>;
}
