'use client';

import { ReactNode, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../lib/language';

// The native dialog keeps keyboard focus inside and closes with Escape.
export default function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);

  return <dialog className="modal" ref={ref} onClose={onClose} aria-labelledby="dialog-title">
    <div className="modal-head"><h2 id="dialog-title">{title}</h2><button type="button" className="icon-button" onClick={() => ref.current?.close()} aria-label={t('Close')}><X/></button></div>
    {children}
  </dialog>;
}
