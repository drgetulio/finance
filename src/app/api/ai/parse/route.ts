// POST /api/ai/parse — interpreta lançamentos descritos em linguagem natural
import { NextResponse } from 'next/server';
import type { AiTxDraft } from '@/lib/types';
import {
  getAnthropic,
  noKeyResponse,
  catchApi,
  checkAccess,
  extractJSON,
  messageText,
  sanitizeDraft,
  categoriesForPrompt,
  cardsForPrompt,
  MAX_TEXT_LEN,
  MODEL,
  type CategoryRef,
  type CardRef,
} from '../_lib';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface ParseBody {
  text: string;
  history?: string[];
  categories: CategoryRef[];
  cards: CardRef[];
  today: string; // YYYY-MM-DD
}

interface ModelParseResult {
  txs?: Partial<AiTxDraft>[];
  reply?: string;
}

export async function POST(req: Request) {
  const denied = await checkAccess(req);
  if (denied) return denied;
  const anthropic = getAnthropic();
  if (!anthropic) return noKeyResponse();

  try {
    const body = (await req.json()) as ParseBody;
    const { today } = body;
    const categories = Array.isArray(body.categories) ? body.categories : [];
    const cards = Array.isArray(body.cards) ? body.cards : [];
    const history = Array.isArray(body.history)
      ? body.history.filter((h) => typeof h === 'string').slice(-10).map((h) => h.slice(0, MAX_TEXT_LEN))
      : [];

    if (typeof body.text !== 'string' || !body.text.trim()) {
      return NextResponse.json({ ok: false, error: 'parse' });
    }
    const text = body.text.slice(0, MAX_TEXT_LEN);

    const historyBlock = history.length
      ? ['', 'Mensagens anteriores da conversa (contexto):', ...history.map((h) => `- ${h}`)].join('\n')
      : '';

    const prompt = [
      'Você é o assistente de um app brasileiro de controle de gastos.',
      'O usuário descreve lançamentos financeiros em linguagem natural, possivelmente vários de uma vez.',
      'Exemplo: "almoço 54 reais no Fogo de Chão ontem no cartão Nubank, e 200 de mercado".',
      '',
      `Data de hoje: ${today}`,
      '',
      'Categorias disponíveis (id: nome — tipo):',
      categoriesForPrompt(categories),
      '',
      'Cartões disponíveis (id: nome):',
      cardsForPrompt(cards),
      historyBlock,
      '',
      'Mensagem do usuário:',
      `"""${text}"""`,
      '',
      'Responda SOMENTE com JSON válido, sem nenhum texto antes ou depois.',
      '',
      'Se a mensagem contiver as informações essenciais (pelo menos o valor de cada lançamento), responda:',
      '{"txs": [{',
      '  "type": "expense" | "income",',
      '  "amount": <número inteiro em centavos>,',
      '  "description": "<descrição curta em pt-BR>",',
      '  "merchant": "<estabelecimento>" ou null,',
      '  "date": "YYYY-MM-DD",',
      '  "categoryId": "<id de uma das categorias fornecidas>" ou null,',
      '  "paymentMethod": "pix" | "debit" | "credit" | "cash" | "other",',
      '  "cardId": "<id de um dos cartões fornecidos>" ou null,',
      '  "installments": <número de parcelas, 1 se não houver>',
      '}, ...]}',
      '',
      'Regras:',
      '- Pode haver VÁRIAS transações na mesma mensagem — devolva uma entrada em "txs" para cada uma.',
      '- "amount" em centavos, inteiro. Ex.: "54 reais" → 5400; "R$ 12,50" → 1250.',
      `- Datas relativas ("ontem", "anteontem", "sexta passada", "dia 5") devem ser resolvidas com base em hoje (${today}), no formato YYYY-MM-DD. Sem menção de data, use ${today}.`,
      '- Se o texto citar um cartão com nome igual ou parecido com um dos fornecidos, use o id desse cartão em "cardId" e defina "paymentMethod": "credit".',
      '- Parcelamentos ("em 10x", "parcelado em 3 vezes") → "installments" com o número de parcelas (e o valor TOTAL em "amount").',
      '- "categoryId": escolha o id mais adequado entre os fornecidos (do mesmo tipo da transação); se nenhum servir, null.',
      '- "type": "income" para recebimentos (salário, pix recebido etc.); caso contrário "expense".',
      '',
      'Se faltar informação essencial (principalmente o VALOR de algum lançamento), NÃO devolva "txs".',
      'Em vez disso, responda: {"reply": "<pergunta curta e objetiva em pt-BR pedindo o que falta>"}',
    ].join('\n');

    const msg = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const result = extractJSON<ModelParseResult>(messageText(msg));
    if (!result) return NextResponse.json({ ok: false, error: 'parse' });

    if (Array.isArray(result.txs) && result.txs.length > 0) {
      const txs: AiTxDraft[] = [];
      for (const raw of result.txs) {
        const tx = sanitizeDraft(raw, categories, cards, today);
        if (tx) txs.push(tx);
      }
      if (txs.length > 0) return NextResponse.json({ ok: true, txs });
    }

    if (typeof result.reply === 'string' && result.reply.trim()) {
      return NextResponse.json({ ok: true, reply: result.reply.trim() });
    }

    return NextResponse.json({ ok: false, error: 'parse' });
  } catch (err) {
    return catchApi(err);
  }
}
