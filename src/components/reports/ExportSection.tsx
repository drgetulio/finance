'use client';

import React from 'react';
import type { Card, Category, Member, PaymentMethod, Transaction } from '@/lib/types';
import { shortDate } from '@/lib/format';
import { List, Row } from '@/components/ui/List';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useUI } from '@/lib/state/ui';
import { NO_CATEGORY_NAME } from '@/components/reports/lib';

const METHOD_LABEL: Record<PaymentMethod, string> = {
  pix: 'Pix',
  debit: 'Débito',
  credit: 'Crédito',
  cash: 'Dinheiro',
  other: 'Outro',
};

const CSV_HEADER = [
  'Data',
  'Tipo',
  'Descrição',
  'Estabelecimento',
  'Categoria',
  'Valor',
  'Método',
  'Cartão',
  'Pessoa',
  'Parcela',
  'Notas',
];

/** Escapa campo CSV (separador ';', aspas dobradas) */
function csvField(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function buildCsv(
  txs: Transaction[],
  categories: Category[],
  cards: Card[],
  members: Member[]
): string {
  const catById = new Map(categories.map((c) => [c.id, c.name]));
  const cardById = new Map(cards.map((c) => [c.id, c.name]));
  const memberById = new Map(members.map((m) => [m.id, m.name]));
  const rows = [...txs]
    .sort((a, b) =>
      a.date === b.date ? a.createdAt.localeCompare(b.createdAt) : a.date.localeCompare(b.date)
    )
    .map((t) =>
      [
        shortDate(t.date),
        t.type === 'expense' ? 'Despesa' : 'Receita',
        t.description,
        t.merchant ?? '',
        t.categoryId !== null ? (catById.get(t.categoryId) ?? NO_CATEGORY_NAME) : NO_CATEGORY_NAME,
        (t.amount / 100).toFixed(2).replace('.', ','),
        METHOD_LABEL[t.paymentMethod],
        t.cardId !== null ? (cardById.get(t.cardId) ?? '') : '',
        memberById.get(t.memberId) ?? '',
        t.installmentNum !== null && t.installmentTotal !== null
          ? `${t.installmentNum}/${t.installmentTotal}`
          : '',
        t.notes ?? '',
      ]
        .map(csvField)
        .join(';')
    );
  return [CSV_HEADER.join(';'), ...rows].join('\r\n');
}

/** Baixa o CSV com BOM (compatível com Excel BR) */
function downloadCsv(filename: string, content: string): void {
  const BOM = String.fromCharCode(0xfeff);
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function countLabel(n: number): string {
  return n === 1 ? '1 lançamento' : `${n} lançamentos`;
}

function IconBadge({ name, bg }: { name: IconName; bg: string }) {
  return (
    <div
      className="flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-white"
      style={{ background: bg }}
    >
      <Icon name={name} size={17} strokeWidth={2.2} />
    </div>
  );
}

/** Seção "Exportar": CSV do mês, CSV completo e salvar como PDF */
export function ExportSection({
  transactions,
  monthTxs,
  month,
  categories,
  cards,
  members,
}: {
  transactions: Transaction[];
  monthTxs: Transaction[];
  month: string;
  categories: Category[];
  cards: Card[];
  members: Member[];
}) {
  const { toast } = useUI();

  const exportMonth = () => {
    downloadCsv(`gastos-${month}.csv`, buildCsv(monthTxs, categories, cards, members));
    toast('CSV do mês exportado');
  };

  const exportAll = () => {
    downloadCsv('gastos-completo.csv', buildCsv(transactions, categories, cards, members));
    toast('CSV completo exportado');
  };

  return (
    <List header="Exportar" className="no-print">
      <Row
        icon={<IconBadge name="download" bg="var(--green)" />}
        title="Exportar CSV do mês"
        subtitle={countLabel(monthTxs.length)}
        onClick={exportMonth}
      />
      <Row
        icon={<IconBadge name="download" bg="var(--tint)" />}
        title="Exportar CSV completo"
        subtitle={countLabel(transactions.length)}
        onClick={exportAll}
      />
      <Row
        icon={<IconBadge name="doc" bg="var(--red)" />}
        title="Salvar como PDF"
        subtitle="Imprime os relatórios desta tela"
        onClick={() => window.print()}
      />
    </List>
  );
}
