// Utilidades de formatação (pt-BR / R$) e datas

export function formatCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/** "R$ 1.234" sem centavos, para resumos */
export function formatCentsShort(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

/** Converte string digitada ("54", "54,90", "1.234,56", "54.90") em centavos */
export function parseAmount(text: string): number {
  const clean = text.replace(/[^\d,.-]/g, '').trim();
  if (!clean) return 0;
  let normalized: string;
  if (clean.includes(',')) {
    // vírgula presente: pontos são separador de milhar ("1.234,56")
    normalized = clean.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(clean)) {
    // só pontos em padrão de milhar ("1.234")
    normalized = clean.replace(/\./g, '');
  } else {
    // ponto único como decimal ("54.90") ou número puro
    normalized = clean;
  }
  const value = parseFloat(normalized);
  if (isNaN(value)) return 0;
  return Math.round(Math.abs(value) * 100);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 'YYYY-MM' do mês da data */
export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function currentMonthKey(): string {
  return todayISO().slice(0, 7);
}

export function addMonthsISO(iso: string, months: number): string {
  const d = parseISODate(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return toISODate(d);
}

const MONTHS_PT = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "junho de 2026" a partir de 'YYYY-MM' */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS_PT[m - 1]} de ${y}`;
}

/** "jun" a partir de 'YYYY-MM' */
export function monthShort(key: string): string {
  const m = Number(key.split('-')[1]);
  return MONTHS_PT[m - 1].slice(0, 3);
}

/** "Hoje", "Ontem" ou "terça-feira, 30 de junho" */
export function dayLabel(iso: string): string {
  const today = todayISO();
  if (iso === today) return 'Hoje';
  if (iso === addDaysISO(today, -1)) return 'Ontem';
  const d = parseISODate(iso);
  const label = d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** "30/06/2026" */
export function shortDate(iso: string): string {
  const d = parseISODate(iso);
  return d.toLocaleDateString('pt-BR');
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  // Fallback: UUID v4 válido (randomUUID não existe em contexto não seguro, ex. http na LAN)
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
