'use client';

import React, { useMemo } from 'react';
import type { Member, Transaction } from '@/lib/types';
import { formatCents } from '@/lib/format';
import { MemberDot } from '@/components/ui/Bits';

/** Barras horizontais de despesas do mês por membro da família */
export function MemberBars({ txs, members }: { txs: Transaction[]; members: Member[] }) {
  const rows = useMemo(() => {
    const totals = new Map<string, number>();
    for (const t of txs) {
      if (t.type !== 'expense') continue;
      totals.set(t.memberId, (totals.get(t.memberId) ?? 0) + t.amount);
    }
    return members
      .map((member) => ({ member, amount: totals.get(member.id) ?? 0 }))
      .sort((a, b) => b.amount - a.amount);
  }, [txs, members]);

  const max = Math.max(1, ...rows.map((r) => r.amount));

  return (
    <section className="rounded-ios bg-card p-4 shadow-card">
      <h2 className="text-[15px] font-semibold">Por pessoa</h2>
      <div className="mt-3 space-y-3">
        {rows.map(({ member, amount }) => (
          <div key={member.id} className="flex items-center gap-2.5">
            <MemberDot member={member} size={24} />
            <span className="w-[72px] shrink-0 truncate text-[14px]">{member.name}</span>
            <div className="h-[10px] min-w-0 flex-1 overflow-hidden rounded-full bg-fill">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${amount > 0 ? Math.max((amount / max) * 100, 2) : 0}%`,
                  background: member.color,
                }}
              />
            </div>
            <span className="tnum w-[88px] shrink-0 text-right text-[13px] text-label2">
              {formatCents(amount)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
