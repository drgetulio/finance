'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { dayLabel, formatCents, shortDate, todayISO } from '@/lib/format';
import { CategoryBadge } from '@/components/ui/Bits';
import { List, Row } from '@/components/ui/List';
import { Icon } from '@/components/ui/Icon';

/** "Hoje", "Ontem" ou a data curta "30/06/2026" */
function dayText(iso: string): string {
  const label = dayLabel(iso);
  return label === 'Hoje' || label === 'Ontem' ? label : shortDate(iso);
}

/** Seção "Últimos lançamentos": as 5 transações mais recentes + link para a lista completa */
export function RecentTransactions() {
  const { transactions, categories } = useData();
  const { openEdit } = useUI();

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  // Atividade recente: parcelas futuras não entram aqui (ficam em Lançamentos)
  const today = todayISO();
  const recent = transactions.filter((t) => t.date <= today).slice(0, 5);

  if (recent.length === 0) return null;

  return (
    <List header="Últimos lançamentos">
      {recent.map((t) => {
        const income = t.type === 'income';
        return (
          <Row
            key={t.id}
            icon={
              <CategoryBadge
                category={t.categoryId ? catById.get(t.categoryId) : null}
                size={34}
              />
            }
            title={t.description || t.merchant || 'Lançamento'}
            subtitle={dayText(t.date)}
            value={`${income ? '+' : '−'}${formatCents(t.amount)}`}
            valueClass={income ? 'font-medium text-green' : 'font-medium text-label'}
            onClick={() => openEdit(t)}
          />
        );
      })}
      <Link
        href="/lancamentos"
        className="press flex min-h-[44px] w-full items-center justify-center gap-0.5 px-4 py-2.5 text-[16px] text-tint"
      >
        Ver todos
        <Icon name="chevronRight" size={14} strokeWidth={2.6} />
      </Link>
    </List>
  );
}
