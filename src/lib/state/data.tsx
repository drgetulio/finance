'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type {
  Card,
  Category,
  Household,
  Member,
  NewTxInput,
  Recurring,
  Transaction,
} from '../types';
import type { Repo } from '../data/repo';
import { addMonthsISO, currentMonthKey, todayISO, uid } from '../format';
import { cloudEnabled, getSupabase } from '../supabase';

export type AuthState = 'loading' | 'signedOut' | 'ready';

export interface DataAPI {
  mode: 'local' | 'cloud';
  authState: AuthState;
  /** true quando os dados terminaram de carregar */
  ready: boolean;
  me: Member | null;
  members: Member[];
  household: Household | null;
  categories: Category[];
  cards: Card[];
  recurrings: Recurring[];
  /** Todas as transações, ordenadas por data desc */
  transactions: Transaction[];
  refresh(): Promise<void>;
  /** Adiciona um lançamento; parcelas (installments>1 no crédito) viram N transações mensais */
  addTransaction(input: NewTxInput): Promise<void>;
  addMany(inputs: NewTxInput[]): Promise<void>;
  updateTransaction(tx: Transaction): Promise<void>;
  removeTransaction(id: string, opts?: { wholeGroup?: boolean }): Promise<void>;
  saveCategory(c: Category): Promise<void>;
  removeCategory(id: string): Promise<void>;
  saveCard(c: Card): Promise<void>;
  removeCard(id: string): Promise<void>;
  saveRecurring(r: Recurring): Promise<void>;
  removeRecurring(id: string): Promise<void>;
  signOut(): Promise<void>;
}

const DataContext = createContext<DataAPI | null>(null);

/**
 * Cadastro com confirmação de e-mail: a casa fica pendente no localStorage até
 * o primeiro acesso com sessão. Executa a RPC pendente; true = pode tentar de novo.
 */
async function consumePendingHousehold(): Promise<boolean> {
  try {
    const raw = localStorage.getItem('gastos.pendingHousehold');
    if (!raw) return false;
    const p = JSON.parse(raw) as {
      action?: string;
      householdName?: string;
      code?: string;
      userName?: string;
    };
    const supabase = getSupabase();
    if (!supabase) return false;
    if (p.action === 'create') {
      const { error } = await supabase.rpc('create_household', {
        p_household_name: p.householdName || 'Minha casa',
        p_user_name: p.userName || 'Você',
      });
      if (error) throw error;
    } else if (p.action === 'join') {
      const { error } = await supabase.rpc('join_household', {
        p_code: p.code || '',
        p_user_name: p.userName || 'Você',
      });
      if (error) throw error;
    } else {
      return false;
    }
    localStorage.removeItem('gastos.pendingHousehold');
    return true;
  } catch (err) {
    console.error('Falha ao criar/entrar na casa pendente', err);
    // remove a pendência inválida para não entrar em loop
    localStorage.removeItem('gastos.pendingHousehold');
    return false;
  }
}

export function useData(): DataAPI {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve ser usado dentro de <DataProvider>');
  return ctx;
}

function sortTxs(txs: Transaction[]): Transaction[] {
  return [...txs].sort((a, b) =>
    a.date === b.date
      ? b.createdAt.localeCompare(a.createdAt)
      : b.date.localeCompare(a.date)
  );
}

/** Expande um NewTxInput em 1..N transações (parcelamento no crédito) */
function expandInput(input: NewTxInput, memberId: string): Transaction[] {
  const now = new Date().toISOString();
  const n =
    input.installments && input.installments > 1 && input.paymentMethod === 'credit'
      ? Math.min(input.installments, 48)
      : 1;
  const base: Omit<Transaction, 'id' | 'amount' | 'date' | 'installmentGroup' | 'installmentNum' | 'installmentTotal'> = {
    type: input.type,
    description: input.description,
    merchant: input.merchant ?? null,
    categoryId: input.categoryId,
    cardId: input.cardId ?? null,
    paymentMethod: input.paymentMethod,
    memberId,
    source: input.source,
    recurringId: null,
    notes: input.notes ?? null,
    createdAt: now,
  };
  if (n === 1) {
    return [
      {
        ...base,
        id: uid(),
        amount: input.amount,
        date: input.date,
        installmentGroup: null,
        installmentNum: null,
        installmentTotal: null,
      },
    ];
  }
  const group = uid();
  const per = Math.floor(input.amount / n);
  const rest = input.amount - per * n;
  return Array.from({ length: n }, (_, i) => ({
    ...base,
    id: uid(),
    amount: per + (i === 0 ? rest : 0),
    date: addMonthsISO(input.date, i),
    installmentGroup: group,
    installmentNum: i + 1,
    installmentTotal: n,
  }));
}

function nextMonthKey(mk: string): string {
  const [y, m] = mk.split('-').map(Number);
  const d = new Date(y, m, 1); // m já é o índice do mês seguinte (1-based → 0-based+1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Gera lançamentos de recorrentes vencidas, com backfill de meses em que o app
 * não foi aberto. O controle é o campo lastGeneratedMonth da própria recorrência:
 * meses já processados NUNCA são regenerados — exclusões e edições do usuário
 * são preservadas. Ids determinísticos ('rec-<id>-<YYYY-MM>') + checagem de
 * existência protegem contra corrida entre dois aparelhos da família.
 */
function generateDueRecurrings(
  recurrings: Recurring[],
  transactions: Transaction[],
  meId: string
): { txs: Transaction[]; updated: Recurring[] } {
  const nowMk = currentMonthKey();
  const today = todayISO();
  const now = new Date().toISOString();
  const existingIds = new Set(transactions.map((t) => t.id));
  const txs: Transaction[] = [];
  const updated: Recurring[] = [];
  for (const r of recurrings) {
    if (!r.active) continue;
    // Começa no mês seguinte ao último processado; recorrência nova começa no mês corrente
    let mk = r.lastGeneratedMonth ? nextMonthKey(r.lastGeneratedMonth) : nowMk;
    let last: string | null = null;
    let guard = 0;
    while (mk <= nowMk && guard < 24) {
      const date = `${mk}-${String(r.day).padStart(2, '0')}`;
      if (date > today) break; // ainda não venceu (só acontece no mês corrente)
      const id = `rec-${r.id}-${mk}`;
      if (!existingIds.has(id)) {
        txs.push({
          id,
          type: r.type,
          amount: r.amount,
          description: r.description,
          merchant: null,
          date,
          categoryId: r.categoryId,
          cardId: r.cardId,
          paymentMethod: r.paymentMethod,
          memberId: meId,
          source: 'recurring',
          installmentGroup: null,
          installmentNum: null,
          installmentTotal: null,
          recurringId: r.id,
          notes: null,
          createdAt: now,
        });
      }
      last = mk;
      mk = nextMonthKey(mk);
      guard++;
    }
    if (last && last !== (r.lastGeneratedMonth ?? null)) {
      updated.push({ ...r, lastGeneratedMonth: last });
    }
  }
  return { txs, updated };
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const mode = cloudEnabled ? 'cloud' : 'local';
  const [authState, setAuthState] = useState<AuthState>(cloudEnabled ? 'loading' : 'ready');
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Member | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [household, setHousehold] = useState<Household | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [recurrings, setRecurrings] = useState<Recurring[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadNonce, setLoadNonce] = useState(0);
  const repoRef = useRef<Repo | null>(null);

  // Autenticação (somente modo nuvem)
  useEffect(() => {
    if (!cloudEnabled) return;
    const supabase = getSupabase()!;
    supabase.auth.getSession().then(({ data }) => {
      setAuthState(data.session ? 'ready' : 'signedOut');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthState(session ? 'ready' : 'signedOut');
      if (!session) {
        repoRef.current = null;
        setReady(false);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadAll = useCallback(async (repo: Repo) => {
    const [m, ms, hh, cats, cds, recs, txs] = await Promise.all([
      repo.getMe(),
      repo.getMembers(),
      repo.getHousehold(),
      repo.getCategories(),
      repo.getCards(),
      repo.getRecurrings(),
      repo.getTransactions(),
    ]);
    let allTxs = sortTxs(txs);
    // Lança recorrentes vencidas (com backfill de meses perdidos)
    const { txs: due, updated } = generateDueRecurrings(recs, allTxs, m.id);
    let finalRecs = recs;
    if (due.length > 0) {
      await repo.addTransactions(due);
      allTxs = sortTxs([...allTxs, ...due]);
    }
    if (updated.length > 0) {
      await Promise.all(updated.map((r) => repo.saveRecurring(r)));
      const byId = new Map(updated.map((r) => [r.id, r] as const));
      finalRecs = recs.map((r) => byId.get(r.id) ?? r);
    }
    setMe(m);
    setMembers(ms);
    setHousehold(hh);
    setCategories(cats);
    setCards(cds);
    setRecurrings(finalRecs);
    setTransactions(allTxs);
  }, []);

  // Inicialização do repositório + carga (com retry: durante o cadastro na nuvem,
  // o profile pode ainda estar sendo criado pela RPC quando a sessão surge)
  useEffect(() => {
    if (authState !== 'ready') return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    (async () => {
      try {
        let repo = repoRef.current;
        if (!repo) {
          if (cloudEnabled) {
            const { CloudRepo } = await import('../data/cloud');
            repo = new CloudRepo();
          } else {
            const { LocalRepo } = await import('../data/local');
            repo = new LocalRepo();
          }
          await repo.init();
          repoRef.current = repo;
        }
        if (cancelled) return;
        await loadAll(repo);
        if (!cancelled) setReady(true);
      } catch (err) {
        console.error('Falha ao carregar dados', err);
        if (cancelled) return;
        if (cloudEnabled && err instanceof Error && err.message === 'profile_not_found') {
          // Sessão existe mas a casa nunca foi criada (cadastro com confirmação
          // de e-mail): executa a pendência salva; sem pendência, volta ao login,
          // onde o passo de criar/entrar numa casa é oferecido.
          const handled = await consumePendingHousehold();
          if (!handled) {
            await getSupabase()!.auth.signOut();
            return;
          }
        }
        if (!cancelled) {
          retryTimer = setTimeout(() => setLoadNonce((n) => n + 1), 2500);
        }
      }
    })();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [authState, loadAll, loadNonce]);

  const refresh = useCallback(async () => {
    if (repoRef.current) await loadAll(repoRef.current);
  }, [loadAll]);

  const addTransaction = useCallback(
    async (input: NewTxInput) => {
      const repo = repoRef.current;
      if (!repo || !me) throw new Error('Dados não carregados');
      const txs = expandInput(input, me.id);
      await repo.addTransactions(txs);
      setTransactions((prev) => sortTxs([...prev, ...txs]));
    },
    [me]
  );

  const addMany = useCallback(
    async (inputs: NewTxInput[]) => {
      const repo = repoRef.current;
      if (!repo || !me) throw new Error('Dados não carregados');
      const txs = inputs.flatMap((i) => expandInput(i, me.id));
      await repo.addTransactions(txs);
      setTransactions((prev) => sortTxs([...prev, ...txs]));
    },
    [me]
  );

  const updateTransaction = useCallback(async (tx: Transaction) => {
    const repo = repoRef.current;
    if (!repo) throw new Error('Dados não carregados');
    await repo.updateTransaction(tx);
    setTransactions((prev) => sortTxs(prev.map((t) => (t.id === tx.id ? tx : t))));
  }, []);

  const removeTransaction = useCallback(
    async (id: string, opts?: { wholeGroup?: boolean }) => {
      const repo = repoRef.current;
      if (!repo) throw new Error('Dados não carregados');
      const tx = transactions.find((t) => t.id === id);
      if (opts?.wholeGroup && tx?.installmentGroup) {
        await repo.deleteInstallmentGroup(tx.installmentGroup);
        setTransactions((prev) => prev.filter((t) => t.installmentGroup !== tx.installmentGroup));
      } else {
        await repo.deleteTransaction(id);
        setTransactions((prev) => prev.filter((t) => t.id !== id));
      }
    },
    [transactions]
  );

  const saveCategory = useCallback(async (c: Category) => {
    const repo = repoRef.current;
    if (!repo) throw new Error('Dados não carregados');
    await repo.saveCategory(c);
    setCategories((prev) => {
      const exists = prev.some((x) => x.id === c.id);
      const next = exists ? prev.map((x) => (x.id === c.id ? c : x)) : [...prev, c];
      return [...next].sort((a, b) => a.sort - b.sort);
    });
  }, []);

  const removeCategory = useCallback(
    async (id: string) => {
      const repo = repoRef.current;
      if (!repo) throw new Error('Dados não carregados');
      await repo.deleteCategory(id);
      await refresh(); // transações/recorrentes podem ter perdido a categoria
    },
    [refresh]
  );

  const saveCard = useCallback(async (c: Card) => {
    const repo = repoRef.current;
    if (!repo) throw new Error('Dados não carregados');
    await repo.saveCard(c);
    setCards((prev) =>
      prev.some((x) => x.id === c.id) ? prev.map((x) => (x.id === c.id ? c : x)) : [...prev, c]
    );
  }, []);

  const removeCard = useCallback(
    async (id: string) => {
      const repo = repoRef.current;
      if (!repo) throw new Error('Dados não carregados');
      await repo.deleteCard(id);
      await refresh();
    },
    [refresh]
  );

  const saveRecurring = useCallback(async (r: Recurring) => {
    const repo = repoRef.current;
    if (!repo) throw new Error('Dados não carregados');
    await repo.saveRecurring(r);
    setRecurrings((prev) =>
      prev.some((x) => x.id === r.id) ? prev.map((x) => (x.id === r.id ? r : x)) : [...prev, r]
    );
  }, []);

  const removeRecurring = useCallback(async (id: string) => {
    const repo = repoRef.current;
    if (!repo) throw new Error('Dados não carregados');
    await repo.deleteRecurring(id);
    setRecurrings((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const signOut = useCallback(async () => {
    if (cloudEnabled) {
      await getSupabase()!.auth.signOut();
    }
  }, []);

  const api: DataAPI = {
    mode,
    authState,
    ready,
    me,
    members,
    household,
    categories,
    cards,
    recurrings,
    transactions,
    refresh,
    addTransaction,
    addMany,
    updateTransaction,
    removeTransaction,
    saveCategory,
    removeCategory,
    saveCard,
    removeCard,
    saveRecurring,
    removeRecurring,
    signOut,
  };

  return <DataContext.Provider value={api}>{children}</DataContext.Provider>;
}
