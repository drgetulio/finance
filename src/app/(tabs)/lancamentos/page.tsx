'use client';

import React, { useMemo, useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { Icon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/Bits';
import { Spinner } from '@/components/ui/Controls';
import { useData } from '@/lib/state/data';
import { currentMonthKey, monthKey } from '@/lib/format';
import type { Transaction } from '@/lib/types';
import { MonthNav } from '@/components/transactions/MonthNav';
import { MonthSummary } from '@/components/transactions/MonthSummary';
import { FilterSheet } from '@/components/transactions/FilterSheet';
import { TxList } from '@/components/transactions/TxList';
import { TxDetailSheet } from '@/components/transactions/TxDetailSheet';
import {
  countActiveFilters,
  EMPTY_FILTERS,
  matchesFilters,
  matchesSearch,
  type TxFilters,
} from '@/components/transactions/filters';

export default function LancamentosPage() {
  const { ready, transactions, categories, cards, members } = useData();
  const [month, setMonth] = useState<string>(() => currentMonthKey());
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<TxFilters>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<Transaction | null>(null);

  const activeCount = countActiveFilters(filters);
  const searching = query.trim().length > 0;

  const visible = useMemo(
    () =>
      transactions.filter(
        (t) =>
          monthKey(t.date) === month &&
          matchesFilters(t, filters) &&
          matchesSearch(t, query)
      ),
    [transactions, month, filters, query]
  );

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of visible) {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    }
    return { income, expense };
  }, [visible]);

  return (
    <Screen title="Lançamentos">
      <MonthNav month={month} onChange={setMonth} />

      <MonthSummary income={totals.income} expense={totals.expense} count={visible.length} />

      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[10px] bg-fill px-3 py-2">
          <Icon name="search" size={17} strokeWidth={2.2} className="shrink-0 text-label2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar"
            aria-label="Buscar lançamentos"
            className="w-full min-w-0 bg-transparent text-[16px] placeholder:text-label3"
          />
          {query && (
            <button
              type="button"
              aria-label="Limpar busca"
              onClick={() => setQuery('')}
              className="press flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-fill2 text-label2"
            >
              <Icon name="x" size={10} strokeWidth={2.8} />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className={`press flex shrink-0 items-center gap-1.5 rounded-[10px] px-3 py-2 text-[15px] font-medium ${
            activeCount > 0 ? 'bg-tint-soft text-tint' : 'bg-fill text-label'
          }`}
        >
          <Icon name="tag" size={16} strokeWidth={2} />
          Filtrar
          {activeCount > 0 && (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-tint px-1 text-[11px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {!ready ? (
        <div className="flex justify-center py-14 text-label2">
          <Spinner />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={searching || activeCount > 0 ? '🔍' : '🗓️'}
          title={
            searching || activeCount > 0
              ? 'Nenhum resultado'
              : 'Nenhum lançamento neste mês'
          }
          body={
            searching || activeCount > 0
              ? 'Ajuste a busca ou os filtros e tente de novo.'
              : 'Toque em + para registrar seu primeiro lançamento.'
          }
        />
      ) : (
        <TxList
          transactions={visible}
          categories={categories}
          members={members}
          onSelect={setSelected}
        />
      )}

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onChange={setFilters}
        categories={categories}
        cards={cards}
        members={members}
      />

      <TxDetailSheet tx={selected} onClose={() => setSelected(null)} />
    </Screen>
  );
}
