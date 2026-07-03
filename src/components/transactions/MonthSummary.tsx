'use client';

import React from 'react';
import { formatCents } from '@/lib/format';

/** Card resumo do mês: Entradas / Saídas + contagem de lançamentos */
export function MonthSummary({
  income,
  expense,
  count,
}: {
  income: number;
  expense: number;
  count: number;
}) {
  return (
    <div className="rounded-ios bg-card p-4 shadow-card">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-[13px] font-medium text-label2">Entradas</div>
          <div className="tnum mt-0.5 text-[20px] font-bold text-green">
            {formatCents(income)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[13px] font-medium text-label2">Saídas</div>
          <div className="tnum mt-0.5 text-[20px] font-bold text-red">
            {formatCents(expense)}
          </div>
        </div>
      </div>
      <div className="mt-2.5 border-t border-sep pt-2 text-[13px] text-label2">
        {count === 1 ? '1 lançamento' : `${count} lançamentos`}
      </div>
    </div>
  );
}
