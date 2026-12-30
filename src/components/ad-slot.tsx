'use client';

import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';
import type { Ad } from '../lib/ads';
import { useLanguage } from '../lib/language';
import { photoUrl } from '../lib/market';
import { whatsappTo } from '../lib/phone';

export default function AdSlot({ ad }: { ad: Ad | null }) {
  const { t } = useLanguage();
  if (!ad) return null;
  const inside = <>
    {ad.photo && <img src={photoUrl(ad.photo, true)} alt="" width={96} height={96}/>}
    <span><small>{t('Sponsored')} · {ad.sponsor}</small><b>{ad.title}</b><span>{ad.text}</span></span>
    {ad.link ? <ArrowRight/> : <MessageCircle/>}
  </>;
  return <aside className="ad" aria-label={t('Sponsored')}>
    {ad.link ? <Link href={ad.link}>{inside}</Link>
      : <a href={whatsappTo(ad.phone!, t('Hello, I saw your advert "{title}" on ChengetAi Market.', { title: ad.title }))!} target="_blank" rel="noopener noreferrer sponsored">{inside}</a>}
  </aside>;
}
