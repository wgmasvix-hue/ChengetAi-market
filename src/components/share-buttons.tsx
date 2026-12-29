'use client';

import { useState } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { businessPlace, businessUrl, type Business } from '../lib/businesses';

export default function ShareButtons({ business }: { business: Business }) {
  const [status, setStatus] = useState('');
  const url = businessUrl(business);
  const text = `${business.name}, ${businessPlace(business)}. See contact details on ChengetAi Market:\n${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Link copied.');
    } catch {
      setStatus(`Copy this link: ${url}`);
    }
  }

  return <div className="share">
    <a className="button primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><Share2/> Share on WhatsApp</a>
    <button className="button" onClick={copy}><Copy/> Copy link</button>
    <span role="status">{status}</span>
  </div>;
}
