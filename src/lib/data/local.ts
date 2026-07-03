import type {
  Card,
  Category,
  Household,
  Member,
  Recurring,
  Transaction,
} from '@/lib/types';
import { DEFAULT_CATEGORIES } from '@/lib/defaults';
import { uid } from '@/lib/format';
import type { Repo } from '@/lib/data/repo';

/**
 * Implementação local do Repo em localStorage (modo local/demo, sem login).
 * Todas as quantias em centavos. Datas 'YYYY-MM-DD'.
 */

const KEYS = {
  categories: 'gastos.categories',
  cards: 'gastos.cards',
  transactions: 'gastos.transactions',
  recurrings: 'gastos.recurrings',
  member: 'gastos.member',
  seeded: 'gastos.seeded',
} as const;

const DEFAULT_MEMBER: Member = {
  id: 'me',
  name: 'Você',
  color: '#007AFF',
  isMe: true,
};

function hasWindow(): boolean {
  return typeof window !== 'undefined';
}

/** Leitura JSON segura: retorna o fallback em SSR, chave ausente ou JSON inválido */
function read<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Escrita JSON segura: no-op em SSR ou falha de quota/serialização */
function write(key: string, value: unknown): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // no-op (quota cheia ou storage indisponível)
  }
}

export class LocalRepo implements Repo {
  readonly mode = 'local' as const;

  async init(): Promise<void> {
    if (!hasWindow()) return;
    try {
      if (window.localStorage.getItem(KEYS.seeded)) return;
    } catch {
      return;
    }
    const categories: Category[] = DEFAULT_CATEGORIES.map((c) => ({
      ...c,
      id: uid(),
    }));
    write(KEYS.categories, categories);
    write(KEYS.member, DEFAULT_MEMBER);
    write(KEYS.seeded, '1');
  }

  // ===== Membros / casa =====

  async getMe(): Promise<Member> {
    return read<Member>(KEYS.member, DEFAULT_MEMBER);
  }

  async getMembers(): Promise<Member[]> {
    return [read<Member>(KEYS.member, DEFAULT_MEMBER)];
  }

  async getHousehold(): Promise<Household | null> {
    return null;
  }

  // ===== Categorias =====

  async getCategories(): Promise<Category[]> {
    return read<Category[]>(KEYS.categories, []);
  }

  async saveCategory(c: Category): Promise<void> {
    const list = read<Category[]>(KEYS.categories, []);
    const idx = list.findIndex((x) => x.id === c.id);
    if (idx >= 0) list[idx] = c;
    else list.push(c);
    write(KEYS.categories, list);
  }

  async deleteCategory(id: string): Promise<void> {
    const list = read<Category[]>(KEYS.categories, []);
    write(
      KEYS.categories,
      list.filter((x) => x.id !== id)
    );
    const txs = read<Transaction[]>(KEYS.transactions, []);
    write(
      KEYS.transactions,
      txs.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t))
    );
    const recs = read<Recurring[]>(KEYS.recurrings, []);
    write(
      KEYS.recurrings,
      recs.map((r) => (r.categoryId === id ? { ...r, categoryId: null } : r))
    );
  }

  // ===== Cartões =====

  async getCards(): Promise<Card[]> {
    return read<Card[]>(KEYS.cards, []);
  }

  async saveCard(c: Card): Promise<void> {
    const list = read<Card[]>(KEYS.cards, []);
    const idx = list.findIndex((x) => x.id === c.id);
    if (idx >= 0) list[idx] = c;
    else list.push(c);
    write(KEYS.cards, list);
  }

  async deleteCard(id: string): Promise<void> {
    const list = read<Card[]>(KEYS.cards, []);
    write(
      KEYS.cards,
      list.filter((x) => x.id !== id)
    );
    const txs = read<Transaction[]>(KEYS.transactions, []);
    write(
      KEYS.transactions,
      txs.map((t) => (t.cardId === id ? { ...t, cardId: null } : t))
    );
    const recs = read<Recurring[]>(KEYS.recurrings, []);
    write(
      KEYS.recurrings,
      recs.map((r) => (r.cardId === id ? { ...r, cardId: null } : r))
    );
  }

  // ===== Transações =====

  async getTransactions(): Promise<Transaction[]> {
    const txs = read<Transaction[]>(KEYS.transactions, []);
    return [...txs].sort((a, b) =>
      a.date === b.date
        ? b.createdAt.localeCompare(a.createdAt)
        : b.date.localeCompare(a.date)
    );
  }

  /** UPSERT por id: substitui existentes e acrescenta novas (idempotência das recorrentes) */
  async addTransactions(txs: Transaction[]): Promise<void> {
    if (txs.length === 0) return;
    const current = read<Transaction[]>(KEYS.transactions, []);
    const incoming = new Map(txs.map((t) => [t.id, t]));
    const next: Transaction[] = current.map((t) => {
      const replacement = incoming.get(t.id);
      if (replacement) {
        incoming.delete(t.id);
        return replacement;
      }
      return t;
    });
    for (const t of txs) {
      if (incoming.has(t.id)) next.push(t);
    }
    write(KEYS.transactions, next);
  }

  async updateTransaction(tx: Transaction): Promise<void> {
    const txs = read<Transaction[]>(KEYS.transactions, []);
    write(
      KEYS.transactions,
      txs.map((t) => (t.id === tx.id ? tx : t))
    );
  }

  async deleteTransaction(id: string): Promise<void> {
    const txs = read<Transaction[]>(KEYS.transactions, []);
    write(
      KEYS.transactions,
      txs.filter((t) => t.id !== id)
    );
  }

  async deleteInstallmentGroup(groupId: string): Promise<void> {
    const txs = read<Transaction[]>(KEYS.transactions, []);
    write(
      KEYS.transactions,
      txs.filter((t) => t.installmentGroup !== groupId)
    );
  }

  // ===== Recorrentes =====

  async getRecurrings(): Promise<Recurring[]> {
    return read<Recurring[]>(KEYS.recurrings, []);
  }

  async saveRecurring(r: Recurring): Promise<void> {
    const list = read<Recurring[]>(KEYS.recurrings, []);
    const idx = list.findIndex((x) => x.id === r.id);
    if (idx >= 0) list[idx] = r;
    else list.push(r);
    write(KEYS.recurrings, list);
  }

  async deleteRecurring(id: string): Promise<void> {
    const list = read<Recurring[]>(KEYS.recurrings, []);
    write(
      KEYS.recurrings,
      list.filter((x) => x.id !== id)
    );
  }
}
