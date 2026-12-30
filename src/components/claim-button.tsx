'use client';

import { useState } from 'react';
import type { Business } from '../lib/businesses';
import Submission from './submission';
import { useLanguage } from '../lib/language';

export default function ClaimButton({ business }: { business: Business }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  return <>
    <button className="button" aria-label={`${t('Is this your business? Claim it')}: ${business.name}`} onClick={() => setOpen(true)}>{t('Is this your business? Claim it')}</button>
    {open && <Submission business={business} onClose={() => setOpen(false)}/>}
  </>;
}
