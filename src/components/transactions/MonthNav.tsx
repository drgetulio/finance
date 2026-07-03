'use client';

import React from 'react';
import { Icon } from '@/components/ui/Icon';
import { monthLabel } from '@/lib/format';

/** Navegador de mês: ‹ mês de ano › (permite navegar para o futuro) */
export function MonthNav({
  month,
  onChange,
}: {
  /** 'YYYY-MM' */
  month: string;
  onChange: (month: string) => void;
}) {
  const shift = (delta: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    onChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const label = monthLabel(month);
  return (
    <div className="flex items-center justify-between rounded-ios bg-card px-1.5 py-1 shadow-card">
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => shift(-1)}
        className="press flex h-10 w-10 items-center justify-center rounded-full text-tint"
      >
        <Icon name="chevronLeft" size={20} strokeWidth={2.4} />
      </button>
      <span className="text-[16px] font-semibold">
        {label.charAt(0).toUpperCase() + label.slice(1)}
      </span>
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => shift(1)}
        className="press flex h-10 w-10 items-center justify-center rounded-full text-tint"
      >
        <Icon name="chevronRight" size={20} strokeWidth={2.4} />
      </button>
    </div>
  );
}
