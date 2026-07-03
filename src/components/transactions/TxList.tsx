'use client';

import React, { useMemo } from 'react';
import type { Category, Member, Transaction } from '@/lib/types';
import { dayLabel, formatCents } from '@/lib/format';
import { CategoryBadge, MemberDot } from '@/components/ui/Bits';
import { SOURCE_EMOJI } from './filters';

function TxRowItem({
  tx,
  category,
  member,
  showMember,
  onClick,
}: {
  tx: Transaction;
  category: Category | undefined;
  member: Member | undefined;
  showMember: boolean;
  onClick: () => void;
}) {
  const isExpense = tx.type === 'expense';
  const sourceEmoji = SOURCE_EMOJI[tx.source];

  const parts: React.ReactNode[] = [];
  if (tx.merchant && tx.merchant !== tx.description) {
    parts.push(
      <span key="merchant" className="truncate">
        {tx.merchant}
      </span>
    );
  }
  parts.push(
    <span key="category" className="truncate">
      {category?.name ?? 'Sem categoria'}
    </span>
  );
  if (tx.installmentNum !== null && tx.installmentTotal !== null) {
    parts.push(
      <span key="installment" className="shrink-0">
        {tx.installmentNum}/{tx.installmentTotal}
      </span>
    );
  }
  if (showMember && member) {
    parts.push(<MemberDot key="member" member={member} size={14} />);
  }
  if (sourceEmoji) {
    parts.push(
      <span key="source" aria-hidden className="shrink-0 text-[11px]">
        {sourceEmoji}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="press flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5"
    >
      <CategoryBadge category={category} />
      <div className="min-w-0 flex-1 text-left">
        <div className="truncate text-[16px] leading-tight">{tx.description}</div>
        <div className="mt-0.5 flex min-w-0 items-center gap-1 text-[13px] text-label2">
          {parts.map((p, i) => (
            <React.Fragment key={i}>
              {i > 0 && (
                <span aria-hidden className="shrink-0 text-label3">
                  ·
                </span>
              )}
              {p}
            </React.Fragment>
          ))}
        </div>
      </div>
      <div
        className={`tnum shrink-0 text-[16px] ${
          isExpense ? 'text-label' : 'font-medium text-green'
        }`}
      >
        {isExpense ? '−' : '+'}
        {formatCents(tx.amount)}
      </div>
    </button>
  );
}

/** Lista de lançamentos agrupada por dia (grupos em ordem de data desc) */
export function TxList({
  transactions,
  categories,
  members,
  onSelect,
}: {
  /** Já ordenadas por data desc */
  transactions: Transaction[];
  categories: Category[];
  members: Member[];
  onSelect: (tx: Transaction) => void;
}) {
  const catById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );
  const memberById = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );
  const showMember = members.length > 1;

  const groups = useMemo(() => {
    const out: { date: string; txs: Transaction[] }[] = [];
    for (const tx of transactions) {
      const last = out[out.length - 1];
      if (last && last.date === tx.date) last.txs.push(tx);
      else out.push({ date: tx.date, txs: [tx] });
    }
    return out;
  }, [transactions]);

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.date}>
          <h3 className="px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-label2">
            {dayLabel(g.date)}
          </h3>
          <div className="divide-y divide-sep overflow-hidden rounded-ios bg-card shadow-card">
            {g.txs.map((tx) => (
              <TxRowItem
                key={tx.id}
                tx={tx}
                category={tx.categoryId ? catById.get(tx.categoryId) : undefined}
                member={memberById.get(tx.memberId)}
                showMember={showMember}
                onClick={() => onSelect(tx)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
