'use client';

import React, { useMemo } from 'react';
import { useData } from '@/lib/state/data';
import { addDaysISO, addMonthsISO, formatCents, todayISO } from '@/lib/format';
import { List, Row } from '@/components/ui/List';

/**
 * Ciclo ABERTO da fatura de um cartão que fecha em `closingDay`:
 * se hoje.dia > closingDay, vai de (closingDay+1 deste mês) até closingDay do mês que vem;
 * senão, de (closingDay+1 do mês passado) até closingDay deste mês.
 */
function openCycle(closingDay: number, today: string): { start: string; end: string } {
  const day = Number(today.slice(8, 10));
  const close = `${today.slice(0, 7)}-${String(closingDay).padStart(2, '0')}`;
  if (day > closingDay) {
    return { start: addDaysISO(close, 1), end: addMonthsISO(close, 1) };
  }
  return { start: addDaysISO(addMonthsISO(close, -1), 1), end: close };
}

/** Seção "Faturas": total da fatura aberta de cada cartão de crédito */
export function InvoicesSection() {
  const { cards, transactions } = useData();
  const today = todayISO();

  const totals = useMemo(() => {
    const map = new Map<string, number>();
    for (const card of cards) {
      const { start, end } = openCycle(card.closingDay, today);
      let total = 0;
      for (const t of transactions) {
        if (t.paymentMethod !== 'credit' || t.cardId !== card.id) continue;
        if (t.date < start || t.date > end) continue;
        total += t.type === 'expense' ? t.amount : -t.amount;
      }
      map.set(card.id, total);
    }
    return map;
  }, [cards, transactions, today]);

  if (cards.length === 0) return null;

  return (
    <List header="Faturas">
      {cards.map((card) => (
        <Row
          key={card.id}
          icon={
            <span
              className="block h-[12px] w-[12px] rounded-full"
              style={{ background: card.color }}
            />
          }
          title={card.name}
          subtitle={`fecha dia ${card.closingDay} · vence dia ${card.dueDay}`}
          value={formatCents(totals.get(card.id) ?? 0)}
          valueClass="font-medium text-label"
        />
      ))}
    </List>
  );
}
