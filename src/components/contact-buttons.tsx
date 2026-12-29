import { MessageCircle, Phone } from 'lucide-react';
import { telHref, whatsappHref } from '../lib/phone';

export default function ContactButtons({ name, phone, about }: { name: string; phone: string; about?: string }) {
  const whatsapp = whatsappHref(phone, name, about);
  return <div className="contact">
    <a className="contact-call" href={telHref(phone)} aria-label={`Call ${name} on ${phone}`}><Phone/> Call</a>
    {whatsapp && <a className="contact-wa" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Message ${name} on WhatsApp`}><MessageCircle/> WhatsApp</a>}
    <span>{phone}</span>
  </div>;
}
