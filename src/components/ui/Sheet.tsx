'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

/** Bottom sheet estilo iOS. `full` ocupa quase a tela toda (fluxos longos). */
export function Sheet({
  open,
  onClose,
  title,
  children,
  full = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] no-print">
      <div className="anim-fade absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`anim-sheet absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-md flex-col rounded-t-[20px] bg-sysbg shadow-sheet ${
          full ? 'h-[94dvh]' : 'max-h-[90dvh]'
        }`}
      >
        <div className="relative flex shrink-0 items-center justify-center px-4 pb-2 pt-5">
          <div className="absolute left-1/2 top-2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-fill2" />
          {title ? <h2 className="text-[17px] font-semibold">{title}</h2> : <div className="h-6" />}
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="press absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-fill text-label2"
          >
            <Icon name="x" size={15} strokeWidth={2.6} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4">
          <div style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}>
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
