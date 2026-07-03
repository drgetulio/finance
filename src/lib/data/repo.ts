import type {
  Card,
  Category,
  Household,
  Member,
  Recurring,
  Transaction,
} from '../types';

/**
 * Contrato da camada de dados. Duas implementações:
 *  - LocalRepo (src/lib/data/local.ts): localStorage, sem login (modo local/demo)
 *  - CloudRepo (src/lib/data/cloud.ts): Supabase com login e casa compartilhada
 *
 * Todas as quantias em centavos. Datas 'YYYY-MM-DD'.
 */
export interface Repo {
  readonly mode: 'local' | 'cloud';

  /** Prepara o repositório (cria seeds/perfil na 1ª vez). Chamado uma vez, após auth. */
  init(): Promise<void>;

  getMe(): Promise<Member>;
  getMembers(): Promise<Member[]>;
  getHousehold(): Promise<Household | null>;

  getCategories(): Promise<Category[]>;
  saveCategory(c: Category): Promise<void>;
  deleteCategory(id: string): Promise<void>;

  getCards(): Promise<Card[]>;
  saveCard(c: Card): Promise<void>;
  deleteCard(id: string): Promise<void>;

  /** Todas as transações, ordenadas por data desc, depois createdAt desc */
  getTransactions(): Promise<Transaction[]>;
  addTransactions(txs: Transaction[]): Promise<void>;
  updateTransaction(tx: Transaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;
  deleteInstallmentGroup(groupId: string): Promise<void>;

  getRecurrings(): Promise<Recurring[]>;
  saveRecurring(r: Recurring): Promise<void>;
  deleteRecurring(id: string): Promise<void>;
}
