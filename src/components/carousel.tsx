'use client';

import { ReactNode, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../lib/language';

// A row to swipe. It never moves by itself. The arrows are for people with a mouse.
export default function Carousel({ label, children, focusable }: { label: string; children: ReactNode; focusable?: boolean }) {
  const { t } = useLanguage();
  const row = useRef<HTMLUListElement>(null);
  const [started, setStarted] = useState(false);
  const move = (way: 1 | -1) => row.current?.scrollBy({ left: way * row.current.clientWidth * .8 });
  return <div className="carousel" role="group" aria-label={label}>
    <ul ref={row} onScroll={e => setStarted(e.currentTarget.scrollLeft > 8)} tabIndex={focusable ? 0 : undefined}>{children}</ul>
    <button className="back" disabled={!started} onClick={() => move(-1)} aria-label={t('Back')}><ChevronLeft/></button>
    <button className="on" onClick={() => move(1)} aria-label={t('More')}><ChevronRight/></button>
  </div>;
}
