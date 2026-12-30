'use client';

import type { Business } from '../lib/businesses';
import { useLanguage } from '../lib/language';

export default function BusinessDetails({ business: b }: { business: Business }) {
  const { t } = useLanguage();
  return <>
    {b.description && <p>{b.description}</p>}
    <dl>
      {b.phone && <div><dt>{t('Phone')}</dt><dd>{b.phone}</dd></div>}
      {b.address && <div><dt>{t('Address')}</dt><dd>{b.address}</dd></div>}
      {b.hours && <div><dt>{t('Hours')}</dt><dd>{b.hours}</dd></div>}
      {b.rating && <div><dt>{t('Public rating')}</dt><dd>{b.rating}</dd></div>}
      <div><dt>{t('Source')}</dt><dd>{b.confirmed ? t('Confirmed by the owner.') : t('{source}. Not yet confirmed by the owner.', { source: b.source })}</dd></div>
    </dl>
  </>;
}
