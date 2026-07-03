'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useData } from '@/lib/state/data';
import { currentMonthKey, formatCentsShort, monthKey } from '@/lib/format';
import { CategoryBadge, ProgressBar } from '@/components/ui/Bits';
import { List } from '@/components/ui/List';
import { Icon } from '@/components/ui/Icon';

/** Seção "Orçamentos": progresso do gasto do mês por categoria com orçamento definido */
export function BudgetsSection() {
  const { categories, transactions } = useData();
  const mk = currentMonthKey();

  const budgeted = useMemo(
    () => categories.filter((c) => c.type === 'expense' && c.budget != null),
    [categories]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of transactions) {
      if (t.type !== 'expense' || !t.categoryId) continue;
      if (monthKey(t.date) !== mk) continue;
      map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
    }
    return map;
  }, [transactions, mk]);

  if (budgeted.length === 0) {
    return (
      <List header="Orçamentos">
        <Link
          href="/ajustes/categorias"
          className="press flex items-center gap-3 px-4 py-3.5"
        >
          <div className="bg-tint-soft flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full">
            <Icon name="tag" size={19} strokeWidth={2} className="text-tint" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] leading-snug text-label2">
              Defina limites mensais por categoria e acompanhe seus gastos por aqui.
            </p>
            <p className="mt-1 text-[15px] font-medium text-tint">Definir orçamentos ›</p>
          </div>
        </Link>
      </List>
    );
  }

  return (
    <List header="Orçamentos">
      {budgeted.map((c) => {
        const budget = c.budget ?? 0;
        const spent = spentByCategory.get(c.id) ?? 0;
        const over = spent > budget;
        return (
          <div key={c.id} className="flex items-center gap-3 px-4 py-3">
            <CategoryBadge category={c} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[16px] leading-tight">{c.name}</span>
                <span className="tnum shrink-0 text-[13px] text-label2">
                  <span className={over ? 'font-semibold text-red' : 'text-label'}>
                    {formatCentsShort(spent)}
                  </span>{' '}
                  de {formatCentsShort(budget)}
                </span>
              </div>
              <div className="mt-1.5">
                <ProgressBar
                  fraction={budget > 0 ? spent / budget : spent > 0 ? 1.01 : 0}
                  color={c.color}
                />
              </div>
            </div>
          </div>
        );
      })}
    </List>
  );
}
