'use client';

import { WifiOff } from 'lucide-react';
import { useLanguage } from '../lib/language';

export default function OfflineMessage() {
  const { t } = useLanguage();
  return <div className="empty"><WifiOff/><b>{t('No internet connection')}</b><p>{t('This page needs a connection. The business directory still works, including phone numbers.')}</p><a className="button primary" href="/">{t('Open the directory')}</a></div>;
}
