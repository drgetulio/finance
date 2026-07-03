'use client';

import type { PaymentMethod, Transaction, TxSource, TxType } from '@/lib/types';

export type TypeFilter = 'all' | TxType;

/** Filtros da tela de Lançamentos */
export interface TxFilters {
  type: TypeFilter;
  categoryIds: string[];
  memberIds: string[];
  cardIds: string[];
  methods: PaymentMethod[];
}

export const EMPTY_FILTERS: TxFilters = {
  type: 'all',
  categoryIds: [],
  memberIds: [],
  cardIds: [],
  methods: [],
};

export function countActiveFilters(f: TxFilters): number {
  return (
    (f.type !== 'all' ? 1 : 0) +
    f.categoryIds.length +
    f.memberIds.length +
    f.cardIds.length +
    f.methods.length
  );
}

export function matchesFilters(tx: Transaction, f: TxFilters): boolean {
  if (f.type !== 'all' && tx.type !== f.type) return false;
  if (f.categoryIds.length > 0 && (!tx.categoryId || !f.categoryIds.includes(tx.categoryId))) {
    return false;
  }
  if (f.memberIds.length > 0 && !f.memberIds.includes(tx.memberId)) return false;
  if (f.cardIds.length > 0 && (!tx.cardId || !f.cardIds.includes(tx.cardId))) return false;
  if (f.methods.length > 0 && !f.methods.includes(tx.paymentMethod)) return false;
  return true;
}

/** Busca case-insensitive em description / merchant / notes */
export function matchesSearch(tx: Transaction, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [tx.description, tx.merchant, tx.notes].some(
    (s) => s !== null && s.toLowerCase().includes(q)
  );
}

/** Emoji da origem (manual não exibe badge) */
export const SOURCE_EMOJI: Partial<Record<TxSource, string>> = {
  photo: '📷',
  chat: '💬',
  voice: '🎤',
  import: '📄',
  recurring: '🔁',
};

export const SOURCE_LABELS: Record<TxSource, string> = {
  manual: 'Manual',
  photo: 'Foto',
  chat: 'Chat',
  voice: 'Voz',
  import: 'Importação',
  recurring: 'Recorrente',
};
