'use client';

import React from 'react';
import { Icon } from '@/components/ui/Icon';
import { monthLabel } from '@/lib/format';
import { shiftMonth } from '@/components/reports/lib';

/** Navegador de mês: chevrons + rótulo ("Junho de 2026") */
export function MonthNav({
  value,
  onChange,
}: {
  value: string;
  onChange: (mk: string) => void;
}) {
  const label = monthLabel(value);
  return (
    <div className="flex items-center justify-between rounded-ios bg-card px-1.5 py-1.5 shadow-card">
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => onChange(shiftMonth(value, -1))}
        className="press flex h-9 w-9 items-center justify-center rounded-full text-tint"
      >
        <Icon name="chevronLeft" size={20} strokeWidth={2.4} />
      </button>
      <span className="text-[16px] font-semibold">
        {label.charAt(0).toUpperCase() + label.slice(1)}
      </span>
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => onChange(shiftMonth(value, 1))}
        className="press flex h-9 w-9 items-center justify-center rounded-full text-tint"
      >
        <Icon name="chevronRight" size={20} strokeWidth={2.4} />
      </button>
    </div>
  );
}
