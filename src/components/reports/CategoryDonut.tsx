'use client';

import React, { useMemo, useState } from 'react';
import type { Category, Transaction, TxType } from '@/lib/types';
import { formatCents, formatCentsShort } from '@/lib/format';
import { SegmentedControl } from '@/components/ui/Controls';
import { CategoryBadge, EmptyState } from '@/components/ui/Bits';
import { amountsByCategory, formatPercent } from '@/components/reports/lib';

const RADIUS = 70;
const STROKE = 22;
const CIRC = 2 * Math.PI * RADIUS;

/** Donut SVG por categoria com alternância Despesas/Receitas e legenda */
export function CategoryDonut({
  txs,
  categories,
}: {
  txs: Transaction[];
  categories: Category[];
}) {
  const [kind, setKind] = useState<TxType>('expense');

  const slices = useMemo(
    () => amountsByCategory(txs, categories, kind).filter((s) => s.amount > 0),
    [txs, categories, kind]
  );
  const total = slices.reduce((sum, s) => sum + s.amount, 0);

  let acc = 0;
  const segments = slices.map((s) => {
    const len = total > 0 ? (s.amount / total) * CIRC : 0;
    const seg = { ...s, len, offset: acc };
    acc += len;
    return seg;
  });

  return (
    <section className="rounded-ios bg-card p-4 shadow-card">
      <SegmentedControl<TxType>
        options={[
          { value: 'expense', label: 'Despesas' },
          { value: 'income', label: 'Receitas' },
        ]}
        value={kind}
        onChange={setKind}
      />
      {total === 0 ? (
        <EmptyState
          icon="📊"
          title="Sem dados neste mês"
          body={
            kind === 'expense'
              ? 'Nenhuma despesa registrada neste mês.'
              : 'Nenhuma receita registrada neste mês.'
          }
        />
      ) : (
        <>
          <div className="relative mx-auto mt-4 h-[190px] w-[190px]">
            <svg
              viewBox="0 0 180 180"
              className="h-full w-full"
              role="img"
              aria-label={`Distribuição de ${kind === 'expense' ? 'despesas' : 'receitas'} por categoria`}
            >
              <g transform="rotate(-90 90 90)">
                {segments.map((s) => (
                  <circle
                    key={s.id ?? 'sem-categoria'}
                    cx="90"
                    cy="90"
                    r={RADIUS}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={STROKE}
                    strokeDasharray={`${s.len} ${CIRC - s.len}`}
                    strokeDashoffset={-s.offset}
                  />
                ))}
              </g>
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="tnum text-[24px] font-bold leading-tight">
                {formatCentsShort(total)}
              </div>
              <div className="text-[12px] text-label2">
                {kind === 'expense' ? 'Despesas' : 'Receitas'}
              </div>
            </div>
          </div>
          <div className="mt-3 divide-y divide-sep">
            {slices.map((s) => (
              <div key={s.id ?? 'sem-categoria'} className="flex items-center gap-2.5 py-2">
                <CategoryBadge category={s.category} size={28} />
                <span className="min-w-0 flex-1 truncate text-[15px]">{s.name}</span>
                <span className="tnum shrink-0 text-[15px]">{formatCents(s.amount)}</span>
                <span className="tnum w-[52px] shrink-0 text-right text-[13px] text-label2">
                  {formatPercent(s.amount / total)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
