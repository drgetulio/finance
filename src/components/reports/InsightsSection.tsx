'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { AiInsight, Category, Member, Transaction } from '@/lib/types';
import { aiInsights, type InsightsPayload } from '@/lib/ai';
import { Button } from '@/components/ui/Controls';
import { Icon } from '@/components/ui/Icon';
import { amountsByCategory, sumByType } from '@/components/reports/lib';

type InsightsError = 'no_key' | 'network' | 'api';

interface CachedInsights {
  totalExpense: number;
  insights: AiInsight[];
}

function cacheKey(month: string): string {
  return `gastos.insights.${month}`;
}

function readCache(month: string): CachedInsights | null {
  try {
    const raw = localStorage.getItem(cacheKey(month));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedInsights;
    if (typeof parsed.totalExpense !== 'number' || !Array.isArray(parsed.insights)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(month: string, value: CachedInsights): void {
  try {
    localStorage.setItem(cacheKey(month), JSON.stringify(value));
  } catch {
    // armazenamento indisponível — segue sem cache
  }
}

const TONE_CLASS: Record<AiInsight['tone'], string> = {
  good: 'bg-green-soft',
  warn: 'bg-red-soft',
  info: 'bg-card shadow-card',
};

/** Seção "Insights da IA": gera análises do mês com cache em localStorage */
export function InsightsSection({
  month,
  monthTxs,
  prevTxs,
  categories,
  members,
}: {
  month: string;
  monthTxs: Transaction[];
  prevTxs: Transaction[];
  categories: Category[];
  members: Member[];
}) {
  const [insights, setInsights] = useState<AiInsight[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<InsightsError | null>(null);

  const payload = useMemo<InsightsPayload>(() => {
    const currentByCategory = amountsByCategory(monthTxs, categories, 'expense').map((c) => ({
      name: c.name,
      amount: c.amount,
    }));
    const previousByCategory = amountsByCategory(prevTxs, categories, 'expense').map((c) => ({
      name: c.name,
      amount: c.amount,
    }));

    let byMember: { name: string; amount: number }[] | undefined;
    if (members.length > 1) {
      const totals = new Map<string, number>();
      for (const t of monthTxs) {
        if (t.type !== 'expense') continue;
        totals.set(t.memberId, (totals.get(t.memberId) ?? 0) + t.amount);
      }
      byMember = members.map((m) => ({ name: m.name, amount: totals.get(m.id) ?? 0 }));
    }

    const budgets = categories
      .filter((c): c is Category & { budget: number } => c.budget !== null)
      .map((c) => ({
        name: c.name,
        budget: c.budget,
        spent: monthTxs.reduce(
          (sum, t) => (t.type === 'expense' && t.categoryId === c.id ? sum + t.amount : sum),
          0
        ),
      }));

    return {
      monthKey: month,
      current: {
        totalExpense: sumByType(monthTxs, 'expense'),
        totalIncome: sumByType(monthTxs, 'income'),
        byCategory: currentByCategory,
        ...(byMember ? { byMember } : {}),
      },
      previous: {
        totalExpense: sumByType(prevTxs, 'expense'),
        totalIncome: sumByType(prevTxs, 'income'),
        byCategory: previousByCategory,
      },
      budgets,
    };
  }, [month, monthTxs, prevTxs, categories, members]);

  const totalExpense = payload.current.totalExpense;

  // Ao trocar de mês (ou mudar o total), restaura o cache se ainda for válido
  useEffect(() => {
    setError(null);
    const cached = readCache(month);
    if (cached && cached.totalExpense === totalExpense) setInsights(cached.insights);
    else setInsights(null);
  }, [month, totalExpense]);

  const generate = useCallback(
    async (force: boolean) => {
      if (!force) {
        const cached = readCache(month);
        if (cached && cached.totalExpense === totalExpense) {
          setInsights(cached.insights);
          setError(null);
          return;
        }
      }
      setLoading(true);
      setError(null);
      try {
        const res = await aiInsights(payload);
        if (res.ok && res.insights) {
          setInsights(res.insights);
          writeCache(month, { totalExpense, insights: res.insights });
        } else if (res.error === 'no_key') {
          setError('no_key');
        } else {
          setError('api');
        }
      } catch {
        setError('network');
      }
      setLoading(false);
    },
    [month, payload, totalExpense]
  );

  return (
    <section>
      <h3 className="flex items-center gap-1.5 px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-label2">
        <Icon name="sparkles" size={14} strokeWidth={2} />
        Insights da IA
      </h3>
      {insights !== null ? (
        <div className="space-y-2.5">
          {insights.map((ins, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 rounded-ios p-4 ${
                TONE_CLASS[ins.tone] ?? 'bg-card shadow-card'
              }`}
            >
              <span className="text-[22px] leading-none" aria-hidden>
                {ins.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-semibold leading-snug">{ins.title}</div>
                <div className="mt-0.5 text-[13px] leading-snug text-label2">{ins.body}</div>
              </div>
            </div>
          ))}
          <Button
            variant="tinted"
            loading={loading}
            onClick={() => void generate(true)}
            className="no-print"
          >
            Atualizar
          </Button>
        </div>
      ) : error === 'no_key' ? (
        <div className="flex items-start gap-3 rounded-ios bg-card p-4 shadow-card">
          <span className="text-[22px] leading-none" aria-hidden>
            🔑
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-semibold leading-snug">
              Configure a inteligência artificial
            </div>
            <div className="mt-0.5 text-[13px] leading-snug text-label2">
              Para gerar insights do mês, adicione sua chave de API em Ajustes → Inteligência
              artificial.
            </div>
          </div>
        </div>
      ) : error !== null ? (
        <div className="space-y-2.5">
          <div className="flex items-start gap-3 rounded-ios bg-red-soft p-4">
            <span className="text-[22px] leading-none" aria-hidden>
              ⚠️
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold leading-snug">
                Não foi possível gerar os insights
              </div>
              <div className="mt-0.5 text-[13px] leading-snug text-label2">
                {error === 'network'
                  ? 'Verifique sua conexão com a internet e tente novamente.'
                  : 'O serviço de IA retornou um erro. Tente novamente em instantes.'}
              </div>
            </div>
          </div>
          <Button
            variant="tinted"
            loading={loading}
            onClick={() => void generate(true)}
            className="no-print"
          >
            Tentar novamente
          </Button>
        </div>
      ) : (
        <Button
          variant="tinted"
          loading={loading}
          onClick={() => void generate(false)}
          className="no-print"
        >
          <Icon name="sparkles" size={18} strokeWidth={2} />
          Gerar insights do mês
        </Button>
      )}
    </section>
  );
}
