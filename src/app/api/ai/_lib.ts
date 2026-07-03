// Helpers compartilhados pelas rotas /api/ai/*
import Anthropic from '@anthropic-ai/sdk';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { AiTxDraft, PaymentMethod } from '@/lib/types';

// ===== Controle de acesso =====
// Modo nuvem (Supabase configurado): exige token de sessão válido — impede
// que terceiros usem a rota (e a chave da Anthropic) sem estar logados.
// Modo local: rate-limit por IP (melhor esforço por instância serverless).

const RATE_LIMIT_PER_MIN = 30;
const rateMap = new Map<string, { count: number; reset: number }>();

/** Retorna uma resposta de bloqueio, ou null se o acesso está liberado */
export async function checkAccess(req: Request): Promise<NextResponse | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anon) {
    const auth = req.headers.get('authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return NextResponse.json({ ok: false, error: 'auth' }, { status: 401 });
    const supabase = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      return NextResponse.json({ ok: false, error: 'auth' }, { status: 401 });
    }
    return null;
  }
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const now = Date.now();
  const slot = rateMap.get(ip);
  if (!slot || now > slot.reset) {
    rateMap.set(ip, { count: 1, reset: now + 60_000 });
  } else if (++slot.count > RATE_LIMIT_PER_MIN) {
    return NextResponse.json({ ok: false, error: 'rate_limit' }, { status: 429 });
  }
  return null;
}

// Limites de tamanho de entrada
export const MAX_IMAGE_BASE64 = 8_000_000; // ~6 MB de imagem
export const MAX_TEXT_LEN = 4_000;

/** Modelo usado nas chamadas de IA */
export const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';

/** Cliente Anthropic; null se a chave não estiver configurada */
export function getAnthropic(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;
  return new Anthropic({ apiKey });
}

/** Resposta padrão quando não há ANTHROPIC_API_KEY */
export function noKeyResponse(): NextResponse {
  return NextResponse.json({ ok: false, error: 'no_key' });
}

/** Resposta padrão para erros de API (loga no servidor) */
export function catchApi(err: unknown): NextResponse {
  console.error('[api/ai] erro na chamada à API:', err);
  return NextResponse.json({ ok: false, error: 'api' });
}

/** Concatena os blocos de texto de uma resposta da API */
export function messageText(msg: Anthropic.Messages.Message): string {
  return msg.content
    .filter((b): b is Anthropic.Messages.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n');
}

/**
 * Extrai JSON de um texto de resposta do modelo:
 * remove cercas ```json/```, encontra o primeiro bloco {…} ou […]
 * balanceado e faz JSON.parse. Retorna null se falhar.
 */
export function extractJSON<T>(text: string): T | null {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.search(/[{[]/);
  if (start === -1) return null;

  const open = cleaned[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(cleaned.slice(start, i + 1)) as T;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

const PAYMENT_METHODS: PaymentMethod[] = ['pix', 'debit', 'credit', 'cash', 'other'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface CategoryRef {
  id: string;
  name: string;
  type: string;
}

export interface CardRef {
  id: string;
  name: string;
}

/**
 * Valida e normaliza um rascunho de transação vindo do modelo.
 * Retorna null se o valor (amount) for inválido (precisa ser inteiro > 0 em centavos).
 */
export function sanitizeDraft(
  raw: unknown,
  categories: CategoryRef[],
  cards: CardRef[],
  today: string,
): AiTxDraft | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;

  // amount: centavos, inteiro > 0
  if (typeof r.amount !== 'number' || !Number.isFinite(r.amount)) return null;
  const amount = Math.round(r.amount);
  if (!Number.isInteger(amount) || amount <= 0) return null;

  const type = r.type === 'income' ? 'income' : 'expense';

  const merchant = typeof r.merchant === 'string' && r.merchant.trim() ? r.merchant.trim() : null;

  const description =
    typeof r.description === 'string' && r.description.trim()
      ? r.description.trim()
      : merchant ?? 'Lançamento';

  const date = typeof r.date === 'string' && ISO_DATE_RE.test(r.date) ? r.date : today;

  const categoryId =
    typeof r.categoryId === 'string' &&
    categories.some((c) => c.id === r.categoryId && c.type === type)
      ? r.categoryId
      : null;

  const cardId =
    typeof r.cardId === 'string' && cards.some((c) => c.id === r.cardId) ? r.cardId : null;

  let paymentMethod: PaymentMethod = PAYMENT_METHODS.includes(r.paymentMethod as PaymentMethod)
    ? (r.paymentMethod as PaymentMethod)
    : 'other';
  if (cardId) paymentMethod = 'credit';

  let installments = 1;
  if (typeof r.installments === 'number' && Number.isFinite(r.installments)) {
    installments = Math.min(48, Math.max(1, Math.round(r.installments)));
  }

  return { type, amount, description, merchant, date, categoryId, paymentMethod, cardId, installments };
}

/** Lista de categorias formatada para prompts */
export function categoriesForPrompt(categories: CategoryRef[]): string {
  if (!categories.length) return '(nenhuma categoria cadastrada)';
  return categories
    .map((c) => `- ${c.id}: ${c.name} (${c.type === 'income' ? 'receita' : 'despesa'})`)
    .join('\n');
}

/** Lista de cartões formatada para prompts */
export function cardsForPrompt(cards: CardRef[]): string {
  if (!cards.length) return '(nenhum cartão cadastrado)';
  return cards.map((c) => `- ${c.id}: ${c.name}`).join('\n');
}
