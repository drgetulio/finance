'use client';

import React, { useMemo } from 'react';
import { useData } from '@/lib/state/data';
import {
  addMonthsISO,
  currentMonthKey,
  formatCents,
  monthKey,
  monthLabel,
} from '@/lib/format';

/** Card principal do Início: saldo do mês, entradas × saídas e comparação com o mês anterior */
export function HeroCard() {
  const { transactions } = useData();
  const mk = currentMonthKey();
  const prevKey = monthKey(addMonthsISO(`${mk}-01`, -1));

  const { income, expense, prevExpense, hasPrevData } = useMemo(() => {
    let income = 0;
    let expense = 0;
    let prevExpense = 0;
    let hasPrevData = false;
    for (const t of transactions) {
      const k = monthKey(t.date);
      if (k === mk) {
        if (t.type === 'income') income += t.amount;
        else expense += t.amount;
      } else if (k === prevKey) {
        hasPrevData = true;
        if (t.type === 'expense') prevExpense += t.amount;
      }
    }
    return { income, expense, prevExpense, hasPrevData };
  }, [transactions, mk, prevKey]);

  const balance = income - expense;
  const prevName = monthLabel(prevKey).split(' de ')[0];

  let compare: React.ReactNode = null;
  if (hasPrevData && prevExpense > 0) {
    const diff = expense - prevExpense;
    const pct = Math.round((Math.abs(diff) / prevExpense) * 100);
    compare =
      pct === 0 ? (
        <>Gastos iguais aos de {prevName}</>
      ) : (
        <>
          <span className={`font-medium ${diff > 0 ? 'text-red' : 'text-green'}`}>
            {pct}% a {diff > 0 ? 'mais' : 'menos'}
          </span>{' '}
          que em {prevName}
        </>
      );
  }

  return (
    <section className="rounded-ios bg-card px-5 py-6 shadow-card">
      <p className="text-[13px] font-medium uppercase tracking-wide text-label2">
        Saldo do mês
      </p>
      <p
        className={`tnum mt-1 text-[34px] font-bold leading-tight ${
          balance >= 0 ? 'text-green' : 'text-red'
        }`}
      >
        {balance < 0 && '−'}
        {formatCents(Math.abs(balance))}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-sep pt-4">
        <div>
          <p className="text-[13px] text-label2">Entradas</p>
          <p className="tnum mt-0.5 text-[17px] font-semibold text-green">
            {formatCents(income)}
          </p>
        </div>
        <div>
          <p className="text-[13px] text-label2">Saídas</p>
          <p className="tnum mt-0.5 text-[17px] font-semibold text-red">
            {formatCents(expense)}
          </p>
        </div>
      </div>
      {compare && <p className="mt-3 text-[13px] text-label2">{compare}</p>}
    </section>
  );
}
