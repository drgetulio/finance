// POST /api/ai/insights — gera insights financeiros do mês
import { NextResponse } from 'next/server';
import type { AiInsight } from '@/lib/types';
import type { InsightsPayload } from '@/lib/ai';
import { formatCents, monthLabel } from '@/lib/format';
import {
  getAnthropic,
  noKeyResponse,
  catchApi,
  checkAccess,
  extractJSON,
  messageText,
  MODEL,
} from '../_lib';

export const runtime = 'nodejs';
export const maxDuration = 60;

const TONES = ['good', 'warn', 'info'] as const;

function listByName(items: { name: string; amount: number }[]): string {
  if (!items.length) return '(sem dados)';
  return items.map((i) => `- ${i.name}: ${formatCents(i.amount)}`).join('\n');
}

export async function POST(req: Request) {
  const denied = await checkAccess(req);
  if (denied) return denied;
  const anthropic = getAnthropic();
  if (!anthropic) return noKeyResponse();

  try {
    const payload = (await req.json()) as InsightsPayload;
    const { monthKey, current, previous } = payload;
    const budgets = Array.isArray(payload.budgets) ? payload.budgets : [];

    if (!current || !previous || typeof monthKey !== 'string') {
      return NextResponse.json({ ok: false, error: 'parse' });
    }

    const budgetsBlock = budgets.length
      ? budgets
          .map(
            (b) =>
              `- ${b.name}: gasto ${formatCents(b.spent)} de ${formatCents(b.budget)} (${
                b.budget > 0 ? Math.round((b.spent / b.budget) * 100) : 0
              }%)`,
          )
          .join('\n')
      : '(nenhum orçamento definido)';

    const byMemberBlock =
      current.byMember && current.byMember.length
        ? ['', 'Gastos por membro (mês atual):', listByName(current.byMember)].join('\n')
        : '';

    const prompt = [
      'Você é um consultor financeiro pessoal de uma família brasileira que usa um app de controle de gastos.',
      `Analise os dados de ${monthLabel(monthKey)} comparados ao mês anterior e gere de 3 a 5 insights CURTOS e acionáveis.`,
      '',
      `=== Mês atual (${monthKey}) ===`,
      `Despesas totais: ${formatCents(current.totalExpense)}`,
      `Receitas totais: ${formatCents(current.totalIncome)}`,
      'Despesas por categoria:',
      listByName(current.byCategory),
      byMemberBlock,
      '',
      '=== Mês anterior ===',
      `Despesas totais: ${formatCents(previous.totalExpense)}`,
      `Receitas totais: ${formatCents(previous.totalIncome)}`,
      'Despesas por categoria:',
      listByName(previous.byCategory),
      '',
      '=== Orçamentos do mês atual ===',
      budgetsBlock,
      '',
      'Foque em: comparação do mês atual com o anterior, orçamentos estourando ou perto de estourar,',
      'categorias com gastos atípicos e diferenças de gasto entre membros (quando houver dados).',
      '',
      'Responda SOMENTE com JSON válido, sem nenhum texto antes ou depois, no formato:',
      '{"insights": [{"icon": "<um emoji>", "title": "<título com no máximo 40 caracteres>", "body": "<1 a 2 frases em pt-BR>", "tone": "good" | "warn" | "info"}, ...]}',
      '',
      'Regras:',
      '- De 3 a 5 insights, cada um curto e acionável.',
      '- Escreva os valores em reais formatados (ex.: "R$ 1.234,56") — nunca em centavos.',
      '- "tone": "good" para notícias boas, "warn" para alertas (orçamento estourado, gasto crescendo), "info" para observações neutras.',
    ].join('\n');

    const msg = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const result = extractJSON<{ insights?: Partial<AiInsight>[] }>(messageText(msg));
    if (!result || !Array.isArray(result.insights)) {
      return NextResponse.json({ ok: false, error: 'parse' });
    }

    const insights: AiInsight[] = result.insights
      .filter(
        (i): i is Partial<AiInsight> =>
          typeof i === 'object' &&
          i !== null &&
          typeof i.title === 'string' &&
          !!i.title.trim() &&
          typeof i.body === 'string' &&
          !!i.body.trim(),
      )
      .slice(0, 5)
      .map((i) => ({
        icon: typeof i.icon === 'string' && i.icon.trim() ? i.icon.trim() : '💡',
        title: (i.title as string).trim().slice(0, 40),
        body: (i.body as string).trim(),
        tone: TONES.includes(i.tone as (typeof TONES)[number])
          ? (i.tone as AiInsight['tone'])
          : 'info',
      }));

    if (insights.length === 0) {
      return NextResponse.json({ ok: false, error: 'parse' });
    }

    return NextResponse.json({ ok: true, insights });
  } catch (err) {
    return catchApi(err);
  }
}
