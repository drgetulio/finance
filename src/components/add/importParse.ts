// Parsing local (no aparelho) de extratos OFX e CSV para ImportRow[]

import Papa from 'papaparse';
import type { ImportRow } from '@/lib/types';

export type ImportKind = 'statement' | 'invoice';

interface RawEntry {
  date: string; // YYYY-MM-DD
  description: string;
  /** centavos, com sinal */
  signed: number;
}

/** "1.234,56" | "-54,90" | "54.90" | "(12,00)" → centavos com sinal */
function parseMoney(raw: string): number | null {
  let s = raw.replace(/R\$/gi, '').replace(/\s/g, '').trim();
  if (!s) return null;
  if (!/^[\d.,()+-]+$/.test(s) || !/\d/.test(s)) return null;
  const negParens = /^\(.*\)$/.test(s);
  s = s.replace(/[()]/g, '');
  const neg = negParens || s.includes('-');
  s = s.replace(/[+-]/g, '');
  if (!s) return null;
  if (s.includes(',')) {
    // formato brasileiro: ponto de milhar, vírgula decimal
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // só pontos de milhar ("1.234")
    s = s.replace(/\./g, '');
  }
  const v = parseFloat(s);
  if (isNaN(v)) return null;
  const cents = Math.round(v * 100);
  return neg ? -cents : cents;
}

/** "30/06/2026", "30-06-26" ou "2026-06-30" → ISO */
function parseDateStr(raw: string): string | null {
  const s = raw.trim().split(' ')[0];
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(s);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    const mo = m[2].padStart(2, '0');
    const d = m[1].padStart(2, '0');
    if (Number(mo) < 1 || Number(mo) > 12 || Number(d) < 1 || Number(d) > 31) return null;
    return `${y}-${mo}-${d}`;
  }
  return null;
}

function parseOfx(text: string): RawEntry[] {
  const out: RawEntry[] = [];
  const re = /<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|$)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const block = m[1];
    const dt = /<DTPOSTED>\s*(\d{8})/i.exec(block);
    const amt = /<TRNAMT>\s*([+-]?[\d.,]+)/i.exec(block);
    const memo = /<MEMO>\s*([^<\r\n]+)/i.exec(block);
    const name = /<NAME>\s*([^<\r\n]+)/i.exec(block);
    if (!dt || !amt) continue;
    const date = `${dt[1].slice(0, 4)}-${dt[1].slice(4, 6)}-${dt[1].slice(6, 8)}`;
    const value = parseFloat(amt[1].replace(',', '.'));
    if (isNaN(value) || value === 0) continue;
    const description = (memo?.[1] ?? name?.[1] ?? 'Lançamento importado').trim();
    out.push({ date, description, signed: Math.round(value * 100) });
  }
  return out;
}

function parseCsvEntries(text: string): RawEntry[] {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) ?? '';
  const semis = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  const delimiter = semis > 0 && semis >= commas ? ';' : ',';

  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .trim();

  // 1) tentativa com cabeçalho nomeado
  const headered = Papa.parse<Record<string, string>>(text, {
    header: true,
    delimiter,
    skipEmptyLines: true,
  });
  const fields = (headered.meta.fields ?? []).filter(Boolean);
  const findField = (cands: string[]) =>
    fields.find((f) => cands.some((c) => norm(f).includes(c)));
  const dateCol = findField(['data', 'date', 'dia']);
  const amountCol = findField(['valor', 'amount', 'quantia']);
  const descCol = findField(['descri', 'histor', 'lancamento', 'memo', 'title']);

  const out: RawEntry[] = [];
  if (dateCol && amountCol) {
    for (const row of headered.data) {
      const date = parseDateStr(String(row[dateCol] ?? ''));
      const signed = parseMoney(String(row[amountCol] ?? ''));
      if (!date || signed === null || signed === 0) continue;
      const description =
        String((descCol && row[descCol]) || 'Lançamento importado').trim() ||
        'Lançamento importado';
      out.push({ date, description, signed });
    }
    return out;
  }

  // 2) heurística pela primeira linha de dados
  const plain = Papa.parse<string[]>(text, { header: false, delimiter, skipEmptyLines: true });
  const rows = plain.data.filter((r) => Array.isArray(r) && r.length >= 2);
  const sample = rows.find((r) => r.some((c) => parseDateStr(String(c ?? '')) !== null));
  if (!sample) return out;

  const dateIdx = sample.findIndex((c) => parseDateStr(String(c ?? '')) !== null);
  const numericIdxs: number[] = [];
  sample.forEach((c, i) => {
    if (i !== dateIdx && parseMoney(String(c ?? '')) !== null) numericIdxs.push(i);
  });
  let amountIdx = numericIdxs.length > 0 ? numericIdxs[0] : -1;
  // prefere a coluna que tem valores com sinal negativo em alguma linha
  for (const i of numericIdxs) {
    if (rows.some((r) => (parseMoney(String(r[i] ?? '')) ?? 0) < 0)) {
      amountIdx = i;
      break;
    }
  }
  if (amountIdx < 0) return out;

  let descIdx = -1;
  let best = -1;
  sample.forEach((c, i) => {
    if (i === dateIdx || i === amountIdx) return;
    const s = String(c ?? '');
    if (parseMoney(s) !== null || parseDateStr(s) !== null) return;
    if (s.length > best) {
      best = s.length;
      descIdx = i;
    }
  });

  for (const r of rows) {
    const date = parseDateStr(String(r[dateIdx] ?? ''));
    const signed = parseMoney(String(r[amountIdx] ?? ''));
    if (!date || signed === null || signed === 0) continue;
    const description =
      String((descIdx >= 0 && r[descIdx]) || 'Lançamento importado').trim() ||
      'Lançamento importado';
    out.push({ date, description, signed });
  }
  return out;
}

/**
 * Converte o conteúdo do arquivo em ImportRow[].
 * Extrato: valor negativo → despesa, positivo → receita.
 * Fatura: compra (positivo) → despesa; pagamento recebido/estorno (negativo) →
 * receita, para abater a fatura em vez de inflar as despesas.
 */
export function parseImportFile(text: string, fileName: string, kind: ImportKind): ImportRow[] {
  const isOfx = /\.ofx$/i.test(fileName) || /<OFX|<STMTTRN|OFXHEADER/i.test(text);
  const entries = isOfx ? parseOfx(text) : parseCsvEntries(text);
  return entries.map((e) => ({
    date: e.date,
    description: e.description,
    amount: Math.abs(e.signed),
    type:
      kind === 'invoice'
        ? e.signed < 0
          ? 'income'
          : 'expense'
        : e.signed < 0
          ? 'expense'
          : 'income',
  }));
}
