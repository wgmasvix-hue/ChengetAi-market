'use client';

import { Heart } from 'lucide-react';
import { remember, useMemory } from '../lib/memory';
import { useLanguage } from '../lib/language';

export default function SaveButton({ name }: { name: string }) {
  const { t } = useLanguage();
  const saved = useMemory().saved.includes(name);
  return <button className="icon-button save" aria-pressed={saved} aria-label={t('Save {name}', { name })} onClick={() => remember.toggleSaved(name)}><Heart/></button>;
}
