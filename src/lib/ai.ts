// Cliente das rotas de IA (/api/ai/*) para uso nas telas
import { cloudEnabled, getSupabase } from '@/lib/supabase';
import type {
  AiCategorizeResponse,
  AiInsightsResponse,
  AiParseResponse,
  AiReceiptResponse,
  ImportRow,
} from '@/lib/types';

/** Payload da rota /api/ai/insights — valores em centavos */
export type InsightsPayload = {
  monthKey: string; // 'YYYY-MM'
  current: {
    totalExpense: number;
    totalIncome: number;
    byCategory: { name: string; amount: number }[];
    byMember?: { name: string; amount: number }[];
  };
  previous: {
    totalExpense: number;
    totalIncome: number;
    byCategory: { name: string; amount: number }[];
  };
  budgets: { name: string; budget: number; spent: number }[];
};

async function postJSON<T extends { ok: boolean; error?: string }>(
  url: string,
  body: unknown,
): Promise<T> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    // No modo nuvem, as rotas de IA exigem o token de sessão do Supabase
    if (cloudEnabled) {
      const { data } = await getSupabase()!.auth.getSession();
      const token = data.session?.access_token;
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    return (await res.json()) as T;
  } catch {
    return { ok: false, error: 'network' } as T;
  }
}

/** Extrai uma transação de uma foto de cupom/nota/comprovante */
export function aiReceipt(input: {
  imageBase64: string;
  mediaType: string;
  categories: { id: string; name: string; type: string }[];
  cards: { id: string; name: string }[];
  today: string;
}): Promise<AiReceiptResponse> {
  return postJSON<AiReceiptResponse>('/api/ai/receipt', input);
}

/** Interpreta lançamentos descritos em linguagem natural */
export function aiParse(input: {
  text: string;
  history?: string[];
  categories: { id: string; name: string; type: string }[];
  cards: { id: string; name: string }[];
  today: string;
}): Promise<AiParseResponse> {
  return postJSON<AiParseResponse>('/api/ai/parse', input);
}

/** Categoriza linhas de extrato bancário importado */
export function aiCategorize(input: {
  rows: ImportRow[];
  categories: { id: string; name: string; type: string }[];
}): Promise<AiCategorizeResponse> {
  return postJSON<AiCategorizeResponse>('/api/ai/categorize', input);
}

/** Gera insights financeiros do mês */
export function aiInsights(payload: InsightsPayload): Promise<AiInsightsResponse> {
  return postJSON<AiInsightsResponse>('/api/ai/insights', payload);
}
