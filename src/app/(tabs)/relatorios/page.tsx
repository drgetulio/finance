'use client';

import React, { useMemo, useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Controls';
import { useData } from '@/lib/state/data';
import { currentMonthKey, monthKey } from '@/lib/format';
import { MonthNav } from '@/components/reports/MonthNav';
import { CategoryDonut } from '@/components/reports/CategoryDonut';
import { SixMonthBars } from '@/components/reports/SixMonthBars';
import { CompareCard } from '@/components/reports/CompareCard';
import { MemberBars } from '@/components/reports/MemberBars';
import { InsightsSection } from '@/components/reports/InsightsSection';
import { ExportSection } from '@/components/reports/ExportSection';
import { shiftMonth } from '@/components/reports/lib';

export default function RelatoriosPage() {
  const { ready, transactions, categories, cards, members } = useData();
  const [month, setMonth] = useState<string>(() => currentMonthKey());
  const prevMonth = shiftMonth(month, -1);

  const monthTxs = useMemo(
    () => transactions.filter((t) => monthKey(t.date) === month),
    [transactions, month]
  );
  const prevTxs = useMemo(
    () => transactions.filter((t) => monthKey(t.date) === prevMonth),
    [transactions, prevMonth]
  );

  if (!ready) {
    return (
      <Screen title="Relatórios">
        <div className="flex justify-center py-20 text-label2">
          <Spinner />
        </div>
      </Screen>
    );
  }

  return (
    <Screen title="Relatórios">
      <MonthNav value={month} onChange={setMonth} />
      <CategoryDonut txs={monthTxs} categories={categories} />
      <SixMonthBars transactions={transactions} month={month} />
      <CompareCard
        monthTxs={monthTxs}
        prevTxs={prevTxs}
        prevMonth={prevMonth}
        categories={categories}
      />
      {members.length > 1 && <MemberBars txs={monthTxs} members={members} />}
      <InsightsSection
        month={month}
        monthTxs={monthTxs}
        prevTxs={prevTxs}
        categories={categories}
        members={members}
      />
      <ExportSection
        transactions={transactions}
        monthTxs={monthTxs}
        month={month}
        categories={categories}
        cards={cards}
        members={members}
      />
    </Screen>
  );
}
