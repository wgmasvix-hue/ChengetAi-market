'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useLanguage } from '../lib/language';

type InstallEvent = Event & { prompt: () => Promise<void> };
declare global { interface Window { installEvent?: InstallEvent } } // set in app/layout.tsx

// Android browsers offer a prompt. iPhones only have a menu step to explain.
export default function InstallApp() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const { t } = useLanguage();
  const [iphone, setIphone] = useState(false);
  useEffect(() => {
    const offer = () => setEvent(window.installEvent ?? null);
    const done = () => { window.installEvent = undefined; setEvent(null); };
    offer();
    window.addEventListener('installready', offer);
    window.addEventListener('appinstalled', done);
    setIphone(/iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches);
    return () => { window.removeEventListener('installready', offer); window.removeEventListener('appinstalled', done); };
  }, []);
  if (!event && !iphone) return null;
  return <div><Download/><h2>{t('Keep it on your phone')}</h2>
    <p>{t(event ? 'Add ChengetAi Market to your home screen. It opens faster and the directory works without internet.' : 'In Safari, tap Share, then Add to Home Screen. The directory then works without internet.')}</p>
    {event && <button className="button primary" onClick={() => { event.prompt().catch(() => {}); window.installEvent = undefined; setEvent(null); }}>{t('Add to home screen')}</button>}
  </div>;
}
