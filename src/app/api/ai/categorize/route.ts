// POST /api/ai/categorize — categoriza linhas de extrato bancário importado
import { NextResponse } from 'next/server';
import type { ImportRow } from '@/lib/types';
import { formatCents } from '@/lib/format';
import {
  getAnthropic,
  noKeyResponse,
  catchApi,
  checkAccess,
  extractJSON,
  messageText,
  categoriesForPrompt,
  MODEL,
  type CategoryRef,
} from '../_lib';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** Máximo de linhas processadas por requisição */
const MAX_ROWS = 300;
/** Linhas por chamada ao modelo (lotes evitam truncamento por max_tokens) */
const CHUNK_SIZE = 100;

interface CategorizeBody {
  rows: ImportRow[];
  categories: CategoryRef[];
}

interface ModelItem {
  categoryId?: unknown;
  merchant?: unknown;
  description?: unknown;
}

/** Categoriza um lote de linhas em uma chamada ao modelo */
async function categorizeChunk(
  anthropic: NonNullable<ReturnType<typeof getAnthropic>>,
  rows: ImportRow[],
  categories: CategoryRef[],
): Promise<ModelItem[] | null> {
  const rowsBlock = rows
    .map(
      (r, i) =>
        `${i + 1}. [${r.type === 'income' ? 'receita' : 'despesa'}] ${r.date} | ${formatCents(
          r.amount,
        )} | ${r.description}`,
    )
    .join('\n');

  const prompt = [
    'Você é um assistente que organiza extratos bancários brasileiros em um app de controle de gastos.',
    'Para CADA linha do extrato abaixo, devolva a categoria, o estabelecimento e uma descrição limpa.',
    '',
    'Categorias disponíveis (id: nome — tipo):',
    categoriesForPrompt(categories),
    '',
    `Linhas do extrato (${rows.length} no total):`,
    rowsBlock,
    '',
    'Responda SOMENTE com JSON válido, sem nenhum texto antes ou depois, no formato:',
    '{"items": [{"categoryId": "<id>" ou null, "merchant": "<nome limpo>" ou null, "description": "<descrição curta>"}, ...]}',
    '',
    'Regras:',
    `- "items" deve ter EXATAMENTE ${rows.length} elementos, na MESMA ordem das linhas numeradas acima.`,
    '- "categoryId": um dos ids fornecidos, do MESMO tipo da linha (despesa → categoria de despesa; receita → categoria de receita). Se nenhuma servir, null.',
    '- "merchant": nome limpo do estabelecimento/pessoa (ex.: "PAG*RESTAURANTEDOZE" → "Restaurante Doze"). Se não der para identificar, null.',
    '- "description": descrição curta e legível em pt-BR (ex.: "PAG*JoseDaSilva" → "Pagamento José da Silva"; "COMPRA CARTAO 1234 IFOOD" → "iFood").',
  ].join('\n');

  const msg = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 8192,
    messages: [{ role: 'user', content: prompt }],
  });
  if (msg.stop_reason === 'max_tokens') {
    console.error('[api/ai/categorize] resposta truncada por max_tokens');
    return null;
  }

  const result = extractJSON<{ items?: ModelItem[] }>(messageText(msg));
  if (!result || !Array.isArray(result.items) || result.items.length !== rows.length) {
    return null;
  }
  return result.items;
}

export async function POST(req: Request) {
  const denied = await checkAccess(req);
  if (denied) return denied;
  const anthropic = getAnthropic();
  if (!anthropic) return noKeyResponse();

  try {
    const body = (await req.json()) as CategorizeBody;
    const categories = Array.isArray(body.categories) ? body.categories : [];
    let rows = Array.isArray(body.rows) ? body.rows : [];

    if (rows.length === 0) {
      return NextResponse.json({ ok: false, error: 'parse' });
    }
    if (rows.length > MAX_ROWS) rows = rows.slice(0, MAX_ROWS);

    // Lotes de 100 linhas em paralelo: cabem com folga no max_tokens
    const chunks: ImportRow[][] = [];
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      chunks.push(rows.slice(i, i + CHUNK_SIZE));
    }
    const results = await Promise.all(
      chunks.map((chunk) => categorizeChunk(anthropic, chunk, categories)),
    );
    if (results.some((r) => r === null)) {
      return NextResponse.json({ ok: false, error: 'parse' });
    }
    const rawItems = (results as ModelItem[][]).flat();

    const items = rawItems.map((item, i) => {
      const row = rows[i];
      const it = typeof item === 'object' && item !== null ? item : ({} as ModelItem);

      const categoryId =
        typeof it.categoryId === 'string' &&
        categories.some((c) => c.id === it.categoryId && c.type === row.type)
          ? it.categoryId
          : null;

      const merchant =
        typeof it.merchant === 'string' && it.merchant.trim() ? it.merchant.trim() : null;

      const description =
        typeof it.description === 'string' && it.description.trim()
          ? it.description.trim()
          : row.description;

      return { categoryId, merchant, description };
    });

    return NextResponse.json({ ok: true, items });
  } catch (err) {
    return catchApi(err);
  }
}
