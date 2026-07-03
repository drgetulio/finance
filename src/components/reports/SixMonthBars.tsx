'use client';

import React, { useMemo } from 'react';
import type { Transaction } from '@/lib/types';
import { monthKey, monthShort } from '@/lib/format';
import { shiftMonth, sumByType } from '@/components/reports/lib';

const GROUP_W = 56;
const BAR_W = 14;
const GAP = 4;
const BASELINE = 104;
const MAX_BAR = 92;
const SVG_H = 130;

/** Pares de barras (saídas x entradas) dos últimos 6 meses */
export function SixMonthBars({
  transactions,
  month,
}: {
  transactions: Transaction[];
  month: string;
}) {
  const data = useMemo(() => {
    const keys = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
    return keys.map((key) => {
      const txs = transactions.filter((t) => monthKey(t.date) === key);
      return {
        key,
        expense: sumByType(txs, 'expense'),
        income: sumByType(txs, 'income'),
      };
    });
  }, [transactions, month]);

  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.expense, d.income)));
  const width = GROUP_W * data.length;
  const barH = (v: number) => Math.max(2, Math.round((v / maxVal) * MAX_BAR));

  return (
    <section className="rounded-ios bg-card p-4 shadow-card">
      <h2 className="text-[15px] font-semibold">Últimos 6 meses</h2>
      <svg
        viewBox={`0 0 ${width} ${SVG_H}`}
        className="mt-2 w-full"
        role="img"
        aria-label="Saídas e entradas dos últimos 6 meses"
      >
        <line x1={0} y1={BASELINE} x2={width} y2={BASELINE} stroke="var(--sep)" strokeWidth={1} />
        {data.map((d, i) => {
          const x0 = i * GROUP_W + (GROUP_W - (BAR_W * 2 + GAP)) / 2;
          const hExpense = barH(d.expense);
          const hIncome = barH(d.income);
          const selected = d.key === month;
          return (
            <g key={d.key}>
              <rect
                x={x0}
                y={BASELINE - hExpense}
                width={BAR_W}
                height={hExpense}
                rx={3}
                fill="var(--red)"
              />
              <rect
                x={x0 + BAR_W + GAP}
                y={BASELINE - hIncome}
                width={BAR_W}
                height={hIncome}
                rx={3}
                fill="var(--green)"
              />
              <text
                x={i * GROUP_W + GROUP_W / 2}
                y={SVG_H - 8}
                textAnchor="middle"
                fontSize={11}
                fontWeight={selected ? 600 : 400}
                fill={selected ? 'var(--label)' : 'var(--label2)'}
              >
                {monthShort(d.key)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center justify-center gap-4 text-[12px] text-label2">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--red)' }} />
          Saídas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--green)' }} />
          Entradas
        </span>
      </div>
    </section>
  );
}
