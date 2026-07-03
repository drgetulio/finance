// POST /api/ai/receipt — extrai UMA transação de uma foto de cupom/nota/comprovante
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
  MAX_IMAGE_BASE64,
  MODEL,
  type CategoryRef,
  type CardRef,
} from '../_lib';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface ReceiptBody {
  imageBase64: string;
  mediaType: string;
  categories: CategoryRef[];
  cards: CardRef[];
  today: string; // YYYY-MM-DD
}

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

function normalizeMediaType(mediaType: string): ImageMediaType {
  if (
    mediaType === 'image/png' ||
    mediaType === 'image/gif' ||
    mediaType === 'image/webp' ||
    mediaType === 'image/jpeg'
  ) {
    return mediaType;
  }
  return 'image/jpeg';
}

export async function POST(req: Request) {
  const denied = await checkAccess(req);
  if (denied) return denied;
  const anthropic = getAnthropic();
  if (!anthropic) return noKeyResponse();

  try {
    const body = (await req.json()) as ReceiptBody;
    const { imageBase64, mediaType, today } = body;
    const categories = Array.isArray(body.categories) ? body.categories : [];

    if (typeof imageBase64 !== 'string' || !imageBase64) {
      return NextResponse.json({ ok: false, error: 'parse' });
    }
    if (imageBase64.length > MAX_IMAGE_BASE64) {
      return NextResponse.json({ ok: false, error: 'too_large' });
    }

    const prompt = [
      'Você é um extrator de dados financeiros. A imagem é um cupom fiscal, nota fiscal, comanda ou comprovante brasileiro.',
      'Extraia UMA única transação a partir da imagem.',
      '',
      `Data de hoje: ${today}`,
      '',
      'Categorias disponíveis (id: nome — tipo):',
      categoriesForPrompt(categories),
      '',
      'Responda SOMENTE com JSON válido, sem nenhum texto antes ou depois, no formato:',
      '{',
      '  "type": "expense" | "income",',
      '  "amount": <número inteiro, valor TOTAL em centavos>,',
      '  "description": "<descrição curta, ex.: nome do estabelecimento>",',
      '  "merchant": "<nome do estabelecimento>" ou null,',
      '  "date": "YYYY-MM-DD",',
      '  "categoryId": "<id de uma das categorias fornecidas>" ou null,',
      '  "paymentMethod": "pix" | "debit" | "credit" | "cash" | "other",',
      '  "cardId": null,',
      '  "installments": 1',
      '}',
      '',
      'Regras:',
      '- "type": use "income" APENAS se for claramente um comprovante de recebimento; na dúvida, "expense".',
      '- "amount": o valor TOTAL do documento, em centavos (inteiro). Ex.: R$ 54,90 → 5490.',
      `- "date": a data do documento; se não estiver visível, use ${today}.`,
      '- "categoryId": escolha o id mais adequado entre os fornecidos (do mesmo tipo da transação); se nenhum servir, null.',
      '- "paymentMethod": deduza do comprovante (ex.: "PIX", "CRÉDITO", "DÉBITO", "DINHEIRO"); se não der para saber, "other".',
      '- "cardId" deve ser null e "installments" deve ser 1.',
    ].join('\n');

    const msg = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: normalizeMediaType(mediaType),
                data: imageBase64,
              },
            },
            { type: 'text', text: prompt },
          ],
        },
      ],
    });

    const raw = extractJSON<Partial<AiTxDraft>>(messageText(msg));
    if (!raw) return NextResponse.json({ ok: false, error: 'parse' });

    // Sem cartões no sanitize: cardId aqui é sempre null e não pode
    // coagir o paymentMethod para 'credit'
    const tx = sanitizeDraft(raw, categories, [], today);
    if (!tx) return NextResponse.json({ ok: false, error: 'parse' });

    // Comprovante é um lançamento único, sem parcelas/cartão pré-selecionado
    tx.cardId = null;
    tx.installments = 1;

    return NextResponse.json({ ok: true, tx });
  } catch (err) {
    return catchApi(err);
  }
}
