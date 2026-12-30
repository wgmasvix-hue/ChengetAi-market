import { MessageCircle, Phone } from 'lucide-react';
import type { Person } from '../lib/market';
import { telHref, whatsappTo } from '../lib/phone';

export default function PersonContact({ person, message }: { person: Person; message: string }) {
  const whatsapp = whatsappTo(person.phone, message);
  return <div>
    {person.name && <b>{person.name}</b>}
    <div className="contact">
      {whatsapp && <a className="button primary" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle/> WhatsApp</a>}
      <a className="button" href={telHref(person.phone)}><Phone/> Call</a>
      <span>{person.phone}</span>
    </div>
  </div>;
}
