'use client';

import React, { useMemo } from 'react';
import type { Category, Transaction } from '@/lib/types';
import { formatCents } from '@/lib/format';
import { CategoryBadge } from '@/components/ui/Bits';
import { amountsByCategory, monthName, sumByType } from '@/components/reports/lib';

interface Variation {
  id: string | null;
  name: string;
  category: Category | null;
  /** cur − prev em centavos (positivo = gastou mais) */
  delta: number;
}

/** Card comparativo: despesas do mês vs mês anterior + maiores variações */
export function CompareCard({
  monthTxs,
  prevTxs,
  prevMonth,
  categories,
}: {
  monthTxs: Transaction[];
  prevTxs: Transaction[];
  prevMonth: string;
  categories: Category[];
}) {
  const curExpense = sumByType(monthTxs, 'expense');
  const prevExpense = sumByType(prevTxs, 'expense');
  const prevName = monthName(prevMonth);

  const variations = useMemo<Variation[]>(() => {
    const cur = amountsByCategory(monthTxs, categories, 'expense');
    const prev = amountsByCategory(prevTxs, categories, 'expense');
    const map = new Map<string | null, Variation>();
    for (const c of cur) {
      map.set(c.id, { id: c.id, name: c.name, category: c.category, delta: c.amount });
    }
    for (const p of prev) {
      const existing = map.get(p.id);
      if (existing) existing.delta -= p.amount;
      else map.set(p.id, { id: p.id, name: p.name, category: p.category, delta: -p.amount });
    }
    return Array.from(map.values())
      .filter((v) => v.delta !== 0)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 3);
  }, [monthTxs, prevTxs, categories]);

  let headline: React.ReactNode;
  if (curExpense === 0 && prevExpense === 0) {
    headline = <>Sem despesas neste mês nem em {prevName}.</>;
  } else if (prevExpense === 0) {
    headline = (
      <>
        Você não tinha despesas em {prevName}; neste mês gastou{' '}
        <span className="font-semibold text-red">{formatCents(curExpense)}</span>.
      </>
    );
  } else if (curExpense === prevExpense) {
    headline = (
      <>
        Você gastou <span className="font-semibold">o mesmo</span> que em {prevName}.
      </>
    );
  } else {
    const less = curExpense < prevExpense;
    const pct = Math.round((Math.abs(curExpense - prevExpense) / prevExpense) * 100);
    headline = (
      <>
        Você gastou{' '}
        <span className={`font-semibold ${less ? 'text-green' : 'text-red'}`}>
          {pct}% {less ? 'a menos' : 'a mais'}
        </span>{' '}
        que em {prevName}.
      </>
    );
  }

  return (
    <section className="rounded-ios bg-card p-4 shadow-card">
      <h2 className="text-[15px] font-semibold">Comparativo</h2>
      <p className="mt-1.5 text-[15px] leading-snug">{headline}</p>
      {variations.length > 0 && (
        <div className="mt-3">
          <h3 className="text-[13px] font-medium uppercase tracking-wide text-label2">
            Maiores variações
          </h3>
          <div className="mt-1 divide-y divide-sep">
            {variations.map((v) => (
              <div key={v.id ?? 'sem-categoria'} className="flex items-center gap-2.5 py-2">
                <CategoryBadge category={v.category} size={28} />
                <span className="min-w-0 flex-1 truncate text-[15px]">{v.name}</span>
                <span
                  className={`tnum shrink-0 text-[15px] font-medium ${
                    v.delta > 0 ? 'text-red' : 'text-green'
                  }`}
                >
                  {v.delta > 0 ? '+' : '−'}
                  {formatCents(Math.abs(v.delta))}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
