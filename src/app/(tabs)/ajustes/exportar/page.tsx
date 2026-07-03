'use client';

import React from 'react';
import { Screen } from '@/components/ui/Screen';
import { List, Row } from '@/components/ui/List';
import { IconSquare } from '@/components/settings/SettingsBits';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { shortDate } from '@/lib/format';
import { PAYMENT_METHOD_LABELS } from '@/lib/defaults';

/** BOM para o Excel reconhecer UTF-8 */
const BOM = '\uFEFF';

function csvField(v: string): string {
  return /[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function ExportarPage() {
  const { categories, cards, recurrings, transactions, members } = useData();
  const { toast } = useUI();

  function exportCsv() {
    const header = [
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
    // Mesmas convenções do exportador de Relatórios: data crescente e 'Sem categoria'
    const ordered = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
    const lines = ordered.map((t) => {
      const cat = categories.find((c) => c.id === t.categoryId);
      const card = cards.find((c) => c.id === t.cardId);
      const member = members.find((m) => m.id === t.memberId);
      return [
        shortDate(t.date),
        t.type === 'expense' ? 'Despesa' : 'Receita',
        t.description,
        t.merchant ?? '',
        cat?.name ?? 'Sem categoria',
        (t.amount / 100).toFixed(2).replace('.', ','),
        PAYMENT_METHOD_LABELS[t.paymentMethod],
        card?.name ?? '',
        member?.name ?? '',
        t.installmentNum && t.installmentTotal
          ? `${t.installmentNum}/${t.installmentTotal}`
          : '',
        t.notes ?? '',
      ]
        .map(csvField)
        .join(';');
    });
    const csv = BOM + [header.join(';'), ...lines].join('\r\n');
    downloadFile('gastos-lancamentos.csv', csv, 'text/csv;charset=utf-8');
    toast('CSV exportado');
  }

  function exportJson() {
    const backup = {
      categories,
      cards,
      recurrings,
      transactions,
      members,
      exportedAt: new Date().toISOString(),
    };
    downloadFile(
      'gastos-backup.json',
      JSON.stringify(backup, null, 2),
      'application/json'
    );
    toast('Backup gerado');
  }

  return (
    <Screen back={{ href: '/ajustes', label: 'Ajustes' }} title="Exportar dados">
      <List footer="Dica: guarde o arquivo de backup no OneDrive ou Google Drive para não perder seus dados.">
        <Row
          icon={<IconSquare name="doc" color="var(--green)" />}
          title="Exportar CSV"
          subtitle={`Todos os lançamentos (${transactions.length}) · abre no Excel`}
          chevron
          onClick={exportCsv}
        />
        <Row
          icon={<IconSquare name="download" color="var(--tint)" />}
          title="Backup completo (JSON)"
          subtitle="Categorias, cartões, recorrentes e lançamentos"
          chevron
          onClick={exportJson}
        />
        <Row
          icon={<IconSquare name="receipt" color="#8E8E93" />}
          title="Imprimir / salvar PDF"
          subtitle="Usa a impressão do navegador"
          chevron
          onClick={() => window.print()}
        />
      </List>
    </Screen>
  );
}
