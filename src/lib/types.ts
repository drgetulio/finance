// ===== Domínio =====

export type TxType = 'expense' | 'income';

export type PaymentMethod = 'pix' | 'debit' | 'credit' | 'cash' | 'other';

export type TxSource = 'manual' | 'photo' | 'chat' | 'voice' | 'import' | 'recurring';

export interface Category {
  id: string;
  name: string;
  icon: string; // emoji
  color: string; // hex
  type: TxType;
  /** Orçamento mensal em centavos; null = sem orçamento */
  budget: number | null;
  sort: number;
}

export interface Card {
  id: string;
  name: string;
  color: string; // hex
  /** Dia do fechamento da fatura (1-28) */
  closingDay: number;
  /** Dia do vencimento da fatura (1-28) */
  dueDay: number;
}

export interface Member {
  id: string;
  name: string;
  color: string; // hex
  isMe: boolean;
}

export interface Household {
  id: string;
  name: string;
  inviteCode: string;
}

export interface Transaction {
  id: string;
  type: TxType;
  /** Valor em centavos (sempre positivo) */
  amount: number;
  description: string;
  merchant: string | null;
  /** 'YYYY-MM-DD' */
  date: string;
  categoryId: string | null;
  cardId: string | null;
  paymentMethod: PaymentMethod;
  memberId: string;
  source: TxSource;
  installmentGroup: string | null;
  installmentNum: number | null;
  installmentTotal: number | null;
  recurringId: string | null;
  notes: string | null;
  createdAt: string; // ISO
}

export interface Recurring {
  id: string;
  description: string;
  /** Valor em centavos */
  amount: number;
  type: TxType;
  categoryId: string | null;
  /** Dia do mês do lançamento (1-28) */
  day: number;
  paymentMethod: PaymentMethod;
  cardId: string | null;
  active: boolean;
  /**
   * Último mês ('YYYY-MM') já processado pela geração automática.
   * Meses ≤ este nunca são regenerados — exclusões e edições do usuário são preservadas.
   */
  lastGeneratedMonth?: string | null;
}

/** Entrada do formulário/fluxos de adição — expandida em 1..N transações */
export interface NewTxInput {
  type: TxType;
  amount: number; // centavos (valor total)
  description: string;
  merchant?: string | null;
  date: string; // YYYY-MM-DD
  categoryId: string | null;
  cardId?: string | null;
  paymentMethod: PaymentMethod;
  /** Nº de parcelas (>1 divide em parcelas mensais no cartão) */
  installments?: number;
  notes?: string | null;
  source: TxSource;
}

// ===== Contratos da IA (rotas /api/ai/*) =====

export interface AiTxDraft {
  type: TxType;
  amount: number; // centavos
  description: string;
  merchant: string | null;
  date: string; // YYYY-MM-DD
  categoryId: string | null;
  paymentMethod: PaymentMethod;
  cardId: string | null;
  installments: number;
}

export interface AiReceiptResponse {
  ok: boolean;
  error?: 'no_key' | 'parse' | 'api' | string;
  tx?: AiTxDraft;
}

export interface AiParseResponse {
  ok: boolean;
  error?: string;
  txs?: AiTxDraft[];
  /** Resposta conversacional quando faltar informação */
  reply?: string;
}

export interface ImportRow {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // centavos, positivo
  type: TxType;
}

export interface AiCategorizeResponse {
  ok: boolean;
  error?: string;
  items?: { categoryId: string | null; merchant: string | null; description: string }[];
}

export interface AiInsight {
  icon: string; // emoji
  title: string;
  body: string;
  tone: 'good' | 'warn' | 'info';
}

export interface AiInsightsResponse {
  ok: boolean;
  error?: string;
  insights?: AiInsight[];
}
