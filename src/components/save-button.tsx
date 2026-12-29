'use client';

import { Heart } from 'lucide-react';
import { remember, useMemory } from '../lib/memory';

export default function SaveButton({ name }: { name: string }) {
  const saved = useMemory().saved.includes(name);
  return <button className="icon-button save" aria-pressed={saved} aria-label={`Save ${name}`} onClick={() => remember.toggleSaved(name)}><Heart/></button>;
}
