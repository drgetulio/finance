import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import type { Repo } from '@/lib/data/repo';
import type {
  Card,
  Category,
  Household,
  Member,
  PaymentMethod,
  Recurring,
  Transaction,
  TxSource,
  TxType,
} from '@/lib/types';

// ===== Linhas do banco (snake_case) =====

interface ProfileRow {
  id: string;
  household_id: string;
  name: string;
  color: string;
}

interface HouseholdRow {
  id: string;
  name: string;
  invite_code: string;
}

interface CategoryRow {
  id: string;
  household_id: string;
  name: string;
  icon: string;
  color: string;
  type: TxType;
  budget: number | null;
  sort: number;
}

interface CardRow {
  id: string;
  household_id: string;
  name: string;
  color: string;
  closing_day: number;
  due_day: number;
}

interface RecurringRow {
  id: string;
  household_id: string;
  description: string;
  amount: number;
  type: TxType;
  category_id: string | null;
  day: number;
  payment_method: PaymentMethod;
  card_id: string | null;
  active: boolean;
  last_generated_month: string | null;
}

interface TxRow {
  id: string;
  household_id: string;
  member_id: string | null;
  type: TxType;
  amount: number;
  description: string;
  merchant: string | null;
  date: string;
  category_id: string | null;
  card_id: string | null;
  payment_method: PaymentMethod;
  source: TxSource;
  installment_group: string | null;
  installment_num: number | null;
  installment_total: number | null;
  recurring_id: string | null;
  notes: string | null;
  created_at: string;
}

// ===== Mapeamento banco ↔ domínio =====

function categoryFromRow(r: CategoryRow): Category {
  return {
    id: r.id,
    name: r.name,
    icon: r.icon,
    color: r.color,
    type: r.type,
    budget: r.budget === null ? null : Number(r.budget),
    sort: r.sort,
  };
}

function cardFromRow(r: CardRow): Card {
  return {
    id: r.id,
    name: r.name,
    color: r.color,
    closingDay: r.closing_day,
    dueDay: r.due_day,
  };
}

function recurringFromRow(r: RecurringRow): Recurring {
  return {
    id: r.id,
    description: r.description,
    amount: Number(r.amount),
    type: r.type,
    categoryId: r.category_id,
    day: r.day,
    paymentMethod: r.payment_method,
    cardId: r.card_id,
    active: r.active,
    lastGeneratedMonth: r.last_generated_month,
  };
}

function txFromRow(r: TxRow): Transaction {
  return {
    id: r.id,
    type: r.type,
    amount: Number(r.amount),
    description: r.description,
    merchant: r.merchant,
    date: r.date,
    categoryId: r.category_id,
    cardId: r.card_id,
    paymentMethod: r.payment_method,
    memberId: r.member_id ?? '',
    source: r.source,
    installmentGroup: r.installment_group,
    installmentNum: r.installment_num,
    installmentTotal: r.installment_total,
    recurringId: r.recurring_id,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const PROFILE_POLL_INTERVAL_MS = 600;
const PROFILE_POLL_TIMEOUT_MS = 12_000;

/**
 * Repositório na nuvem (Supabase). RLS garante o isolamento por casa;
 * ainda assim, todo insert leva household_id explícito.
 */
export class CloudRepo implements Repo {
  readonly mode = 'cloud' as const;

  private supabase: SupabaseClient;
  private userId = '';
  private householdId = '';
  private profile: ProfileRow | null = null;

  constructor() {
    const client = getSupabase();
    if (!client) throw new Error('supabase_not_configured');
    this.supabase = client;
  }

  /**
   * Obtém o usuário e faz polling do profile (a cada 600ms, por até 12s):
   * logo após o cadastro a RPC create_household/join_household ainda pode
   * estar criando o profile.
   */
  async init(): Promise<void> {
    const { data, error } = await this.supabase.auth.getUser();
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('not_authenticated');
    this.userId = data.user.id;

    const deadline = Date.now() + PROFILE_POLL_TIMEOUT_MS;
    for (;;) {
      const { data: row, error: profileError } = await this.supabase
        .from('profiles')
        .select('id, household_id, name, color')
        .eq('id', this.userId)
        .maybeSingle();
      if (profileError) throw new Error(profileError.message);
      if (row) {
        this.profile = row as ProfileRow;
        this.householdId = this.profile.household_id;
        return;
      }
      if (Date.now() >= deadline) break;
      await sleep(PROFILE_POLL_INTERVAL_MS);
    }
    throw new Error('profile_not_found');
  }

  // ===== Membros / casa =====

  async getMe(): Promise<Member> {
    if (!this.profile) throw new Error('profile_not_found');
    return {
      id: this.profile.id,
      name: this.profile.name,
      color: this.profile.color,
      isMe: true,
    };
  }

  async getMembers(): Promise<Member[]> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, household_id, name, color')
      .eq('household_id', this.householdId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data as ProfileRow[]).map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      isMe: r.id === this.userId,
    }));
  }

  async getHousehold(): Promise<Household | null> {
    const { data, error } = await this.supabase
      .from('households')
      .select('id, name, invite_code')
      .eq('id', this.householdId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as HouseholdRow;
    return { id: row.id, name: row.name, inviteCode: row.invite_code };
  }

  // ===== Categorias =====

  async getCategories(): Promise<Category[]> {
    const { data, error } = await this.supabase
      .from('categories')
      .select('*')
      .eq('household_id', this.householdId)
      .order('sort', { ascending: true });
    if (error) throw new Error(error.message);
    return (data as CategoryRow[]).map(categoryFromRow);
  }

  async saveCategory(c: Category): Promise<void> {
    const row: CategoryRow = {
      id: c.id,
      household_id: this.householdId,
      name: c.name,
      icon: c.icon,
      color: c.color,
      type: c.type,
      budget: c.budget,
      sort: c.sort,
    };
    const { error } = await this.supabase
      .from('categories')
      .upsert(row, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  }

  async deleteCategory(id: string): Promise<void> {
    const { error } = await this.supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // ===== Cartões =====

  async getCards(): Promise<Card[]> {
    const { data, error } = await this.supabase
      .from('cards')
      .select('*')
      .eq('household_id', this.householdId)
      .order('name', { ascending: true });
    if (error) throw new Error(error.message);
    return (data as CardRow[]).map(cardFromRow);
  }

  async saveCard(c: Card): Promise<void> {
    const row: CardRow = {
      id: c.id,
      household_id: this.householdId,
      name: c.name,
      color: c.color,
      closing_day: c.closingDay,
      due_day: c.dueDay,
    };
    const { error } = await this.supabase.from('cards').upsert(row, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  }

  async deleteCard(id: string): Promise<void> {
    // FKs em transactions/recurrings já fazem set null
    const { error } = await this.supabase.from('cards').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // ===== Transações =====

  async getTransactions(): Promise<Transaction[]> {
    // Paginação: o Supabase corta em 1000 linhas por consulta
    const PAGE = 1000;
    const all: TxRow[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { data, error } = await this.supabase
        .from('transactions')
        .select('*')
        .eq('household_id', this.householdId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .range(offset, offset + PAGE - 1);
      if (error) throw new Error(error.message);
      const rows = data as TxRow[];
      all.push(...rows);
      if (rows.length < PAGE) break;
    }
    return all.map(txFromRow);
  }

  async addTransactions(txs: Transaction[]): Promise<void> {
    if (txs.length === 0) return;
    const rows: TxRow[] = txs.map((t) => ({
      id: t.id,
      household_id: this.householdId,
      member_id: t.memberId || null,
      type: t.type,
      amount: t.amount,
      description: t.description,
      merchant: t.merchant,
      date: t.date,
      category_id: t.categoryId,
      card_id: t.cardId,
      payment_method: t.paymentMethod,
      source: t.source,
      installment_group: t.installmentGroup,
      installment_num: t.installmentNum,
      installment_total: t.installmentTotal,
      recurring_id: t.recurringId,
      notes: t.notes,
      created_at: t.createdAt,
    }));
    // Upsert por id: ids determinísticos ('rec-<uuid>-<YYYY-MM>') não duplicam
    const { error } = await this.supabase
      .from('transactions')
      .upsert(rows, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  }

  async updateTransaction(tx: Transaction): Promise<void> {
    const { error } = await this.supabase
      .from('transactions')
      .update({
        member_id: tx.memberId || null,
        type: tx.type,
        amount: tx.amount,
        description: tx.description,
        merchant: tx.merchant,
        date: tx.date,
        category_id: tx.categoryId,
        card_id: tx.cardId,
        payment_method: tx.paymentMethod,
        source: tx.source,
        installment_group: tx.installmentGroup,
        installment_num: tx.installmentNum,
        installment_total: tx.installmentTotal,
        recurring_id: tx.recurringId,
        notes: tx.notes,
      })
      .eq('id', tx.id);
    if (error) throw new Error(error.message);
  }

  async deleteTransaction(id: string): Promise<void> {
    const { error } = await this.supabase.from('transactions').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  async deleteInstallmentGroup(groupId: string): Promise<void> {
    const { error } = await this.supabase
      .from('transactions')
      .delete()
      .eq('installment_group', groupId);
    if (error) throw new Error(error.message);
  }

  // ===== Recorrentes =====

  async getRecurrings(): Promise<Recurring[]> {
    const { data, error } = await this.supabase
      .from('recurrings')
      .select('*')
      .eq('household_id', this.householdId)
      .order('day', { ascending: true });
    if (error) throw new Error(error.message);
    return (data as RecurringRow[]).map(recurringFromRow);
  }

  async saveRecurring(r: Recurring): Promise<void> {
    const row: RecurringRow = {
      id: r.id,
      household_id: this.householdId,
      description: r.description,
      amount: r.amount,
      type: r.type,
      category_id: r.categoryId,
      day: r.day,
      payment_method: r.paymentMethod,
      card_id: r.cardId,
      active: r.active,
      last_generated_month: r.lastGeneratedMonth ?? null,
    };
    const { error } = await this.supabase
      .from('recurrings')
      .upsert(row, { onConflict: 'id' });
    if (error) throw new Error(error.message);
  }

  async deleteRecurring(id: string): Promise<void> {
    // FK em transactions (recurring_id) já faz set null
    const { error } = await this.supabase.from('recurrings').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
}
