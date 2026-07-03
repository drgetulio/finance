// Helpers compartilhados da tela Relatórios (agregações por mês/categoria)

import type { Category, Transaction, TxType } from '@/lib/types';
import { addMonthsISO } from '@/lib/format';

export const NO_CATEGORY_NAME = 'Sem categoria';
export const NO_CATEGORY_COLOR = '#8E8E93';

/** Desloca uma chave 'YYYY-MM' em N meses */
export function shiftMonth(mk: string, delta: number): string {
  return addMonthsISO(`${mk}-01`, delta).slice(0, 7);
}

/** Soma (em centavos) das transações de um tipo */
export function sumByType(txs: Transaction[], type: TxType): number {
  let total = 0;
  for (const t of txs) {
    if (t.type === type) total += t.amount;
  }
  return total;
}

export interface CategoryAmount {
  /** id da categoria ou null (sem categoria / categoria removida) */
  id: string | null;
  name: string;
  color: string;
  category: Category | null;
  amount: number;
}

/** Agrupa transações de um tipo por categoria, ordenado por valor desc */
export function amountsByCategory(
  txs: Transaction[],
  categories: Category[],
  type: TxType
): CategoryAmount[] {
  const byId = new Map<string, Category>(categories.map((c) => [c.id, c]));
  const totals = new Map<string | null, number>();
  for (const t of txs) {
    if (t.type !== type) continue;
    const key = t.categoryId !== null && byId.has(t.categoryId) ? t.categoryId : null;
    totals.set(key, (totals.get(key) ?? 0) + t.amount);
  }
  const out: CategoryAmount[] = [];
  for (const [id, amount] of Array.from(totals.entries())) {
    const category = id !== null ? (byId.get(id) ?? null) : null;
    out.push({
      id,
      name: category?.name ?? NO_CATEGORY_NAME,
      color: category?.color ?? NO_CATEGORY_COLOR,
      category,
      amount,
    });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

/** "12,3%" a partir de uma fração 0..1 */
export function formatPercent(fraction: number): string {
  return (
    (fraction * 100).toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + '%'
  );
}

/** Nome do mês ("junho") a partir de 'YYYY-MM' */
export function monthName(mk: string): string {
  const MONTHS = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
  ];
  const m = Number(mk.split('-')[1]);
  return MONTHS[m - 1];
}
