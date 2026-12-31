'use client';

import Link from 'next/link';
import { useLanguage } from '../lib/language';
import { marketCategories } from '../lib/market';
import { categoryPhoto } from '../lib/market-categories';
import Carousel from './carousel';

type Props = { picked?: string; onPick?: (category: string) => void; href?: (category: string) => string };

// Tiles either filter the list on the page (onPick) or open a page (href).
export default function CategoryCarousel({ picked, onPick, href }: Props) {
  const { t, label } = useLanguage();
  return <Carousel label={t('Type of item')}>{marketCategories.map(x => {
    const inside = <><img src={categoryPhoto(x)} alt="" width={400} height={300} loading="lazy"/><span>{label(x)}</span></>;
    return <li key={x}>{href ? <Link className="tile" href={href(x)} prefetch={false} aria-current={picked === x ? 'page' : undefined}>{inside}</Link>
      : <button className="tile" aria-pressed={picked === x} onClick={() => onPick?.(picked === x ? '' : x)}>{inside}</button>}</li>;
  })}</Carousel>;
}
