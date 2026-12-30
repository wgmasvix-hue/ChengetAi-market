'use client';

import { useState } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { businessPlace, businessUrl, type Business } from '../lib/businesses';
import { useLanguage } from '../lib/language';

export default function ShareButtons({ business }: { business: Business }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState('');
  const url = businessUrl(business);
  const text = `${t('{name}, {place}. See contact details on ChengetAi Market:', { name: business.name, place: businessPlace(business) })}\n${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(t('Link copied.'));
    } catch {
      setStatus(t('Copy this link: {url}', { url }));
    }
  }

  return <div className="share">
    <a className="button primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><Share2/> {t('Share on WhatsApp')}</a>
    <button className="button" onClick={copy}><Copy/> {t('Copy link')}</button>
    <span role="status">{status}</span>
  </div>;
}
