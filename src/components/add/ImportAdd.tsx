'use client';

import React, { useRef, useState } from 'react';
import type { AiCategorizeResponse, ImportRow, NewTxInput } from '@/lib/types';
import { aiCategorize } from '@/lib/ai';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { formatCents, shortDate } from '@/lib/format';
import { Icon } from '@/components/ui/Icon';
import { Button, SegmentedControl, Spinner } from '@/components/ui/Controls';
import { List } from '@/components/ui/List';
import { FieldRow, SelectInput } from '@/components/ui/Fields';
import { parseImportFile, type ImportKind } from './importParse';

type Step = 'pick' | 'busy' | 'review';

interface ReviewRow extends ImportRow {
  id: string;
  checked: boolean;
  duplicate: boolean;
  categoryId: string | null;
  merchant: string | null;
}

/** Fluxo de importação de extrato/fatura: arquivo → parsing local → IA categoriza → revisão */
export function ImportAdd() {
  const { categories, cards, transactions, addMany } = useData();
  const { closeAdd, toast } = useUI();

  const [step, setStep] = useState<Step>('pick');
  const [busyLabel, setBusyLabel] = useState('Lendo o arquivo…');
  const [kind, setKind] = useState<ImportKind>('statement');
  const [cardId, setCardId] = useState<string>(cards[0]?.id ?? '');
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [aiWarning, setAiWarning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setAiWarning(false);
    setBusyLabel('Lendo o arquivo…');
    setStep('busy');
    try {
      const text = await file.text();
      const parsed = parseImportFile(text, file.name, kind);
      if (parsed.length === 0) {
        setError(
          'Não consegui encontrar lançamentos nesse arquivo. Verifique se é um extrato em CSV ou OFX exportado do seu banco.'
        );
        setStep('pick');
        return;
      }

      // Categorização pela IA (uma chamada com todas as linhas)
      setBusyLabel(`Categorizando ${parsed.length} lançamentos…`);
      let items: NonNullable<AiCategorizeResponse['items']> | null = null;
      try {
        const res = await aiCategorize({
          rows: parsed,
          categories: categories.map((c) => ({ id: c.id, name: c.name, type: c.type })),
        });
        if (res.ok && res.items && res.items.length > 0) items = res.items;
        else setAiWarning(true);
      } catch {
        setAiWarning(true);
      }

      const review: ReviewRow[] = parsed.map((r, i) => {
        const ai = items?.[i];
        const duplicate = transactions.some((t) => t.date === r.date && t.amount === r.amount);
        return {
          ...r,
          id: `row-${i}`,
          description: ai?.description?.trim() ? ai.description.trim() : r.description,
          merchant: ai?.merchant ?? null,
          categoryId: ai?.categoryId ?? null,
          duplicate,
          checked: !duplicate,
        };
      });
      setRows(review);
      setStep('review');
    } catch {
      setError('Não consegui abrir esse arquivo. Tente exportar de novo no formato CSV ou OFX.');
      setStep('pick');
    }
  }

  function onInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void handleFile(file);
  }

  const checkedCount = rows.filter((r) => r.checked).length;
  const allChecked = rows.length > 0 && rows.every((r) => r.checked);

  function toggleRow(id: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r)));
  }

  function toggleAll() {
    setRows((prev) => prev.map((r) => ({ ...r, checked: !allChecked })));
  }

  function setRowCategory(id: string, categoryId: string) {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, categoryId: categoryId || null } : r))
    );
  }

  async function doImport() {
    if (checkedCount === 0 || importing) return;
    setImporting(true);
    try {
      const inputs: NewTxInput[] = rows
        .filter((r) => r.checked)
        .map((r) => ({
          type: r.type,
          amount: r.amount,
          description: r.description,
          merchant: r.merchant,
          date: r.date,
          categoryId: r.categoryId,
          cardId: kind === 'invoice' ? (cardId ? cardId : null) : null,
          paymentMethod: kind === 'invoice' ? 'credit' : 'other',
          notes: null,
          source: 'import',
        }));
      await addMany(inputs);
      toast(`${inputs.length} lançamento(s) importados`);
      closeAdd();
    } catch {
      toast('Não foi possível importar');
      setImporting(false);
    }
  }

  return (
    <div className="pb-2 pt-1">
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.ofx,.txt"
        className="hidden"
        onChange={onInput}
      />

      {step === 'pick' && (
        <div className="space-y-4">
          <p className="px-1 text-[14px] leading-snug text-label2">
            No app do seu banco, procure por &ldquo;Exportar extrato&rdquo; e escolha o formato OFX
            ou CSV. O arquivo é processado aqui no seu aparelho.
          </p>

          <SegmentedControl<ImportKind>
            options={[
              { value: 'statement', label: 'Extrato de conta' },
              { value: 'invoice', label: 'Fatura de cartão' },
            ]}
            value={kind}
            onChange={setKind}
          />

          {kind === 'invoice' && (
            <List>
              <FieldRow label="Cartão">
                <SelectInput value={cardId} onChange={setCardId}>
                  {cards.length === 0 ? (
                    <option value="">Sem cartão</option>
                  ) : (
                    cards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </SelectInput>
              </FieldRow>
            </List>
          )}

          {error && (
            <div className="bg-red-soft rounded-ios-sm px-4 py-3 text-[14px] leading-snug text-red">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="press flex w-full flex-col items-center gap-2 rounded-ios border border-dashed border-fill2 bg-card p-6 shadow-card"
          >
            <div className="bg-tint-soft flex h-12 w-12 items-center justify-center rounded-full text-tint">
              <Icon name="upload" size={22} />
            </div>
            <div className="text-[16px] font-semibold">Escolher arquivo</div>
            <div className="text-[13px] text-label2">CSV, OFX ou TXT</div>
          </button>
        </div>
      )}

      {step === 'busy' && (
        <div className="flex flex-col items-center gap-3 py-16 text-label2">
          <Spinner className="text-tint" />
          <span className="text-[15px]">{busyLabel}</span>
        </div>
      )}

      {step === 'review' && (
        <div className="space-y-4">
          {aiWarning && (
            <p className="px-1 text-[13px] leading-snug text-label2">
              A IA não pôde categorizar os lançamentos — escolha as categorias abaixo, se quiser.
            </p>
          )}

          <div className="flex items-center justify-between px-1">
            <span className="text-[14px] text-label2">
              {checkedCount} de {rows.length} selecionados
            </span>
            <button type="button" onClick={toggleAll} className="press text-[15px] font-medium text-tint">
              {allChecked ? 'Desmarcar' : 'Marcar todos'}
            </button>
          </div>

          <div className="divide-y divide-sep overflow-hidden rounded-ios bg-card shadow-card">
            {rows.map((r) => (
              <div key={r.id} className="flex items-start gap-3 px-3.5 py-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={r.checked}
                  aria-label={`Selecionar ${r.description}`}
                  onClick={() => toggleRow(r.id)}
                  className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    r.checked ? 'border-tint bg-tint text-white' : 'border-fill2 bg-transparent'
                  }`}
                >
                  {r.checked && <Icon name="check" size={12} strokeWidth={3.2} />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium leading-tight">
                    {r.description}
                  </div>
                  <div className="mt-0.5 text-[12px] text-label2">
                    {shortDate(r.date)}
                    {r.duplicate && (
                      <span className="text-orange"> · possível duplicata</span>
                    )}
                  </div>
                  <div className="mt-1">
                    <SelectInput
                      value={r.categoryId ?? ''}
                      onChange={(v) => setRowCategory(r.id, v)}
                      className="!justify-start !text-[13px]"
                    >
                      <option value="">Sem categoria</option>
                      {categories
                        .filter((c) => c.type === r.type)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.icon} {c.name}
                          </option>
                        ))}
                    </SelectInput>
                  </div>
                </div>
                <div
                  className={`tnum shrink-0 text-[15px] font-semibold ${
                    r.type === 'income' ? 'text-green' : ''
                  }`}
                >
                  {r.type === 'income' ? '+' : '−'}
                  {formatCents(r.amount)}
                </div>
              </div>
            ))}
          </div>

          <Button onClick={doImport} disabled={checkedCount === 0} loading={importing}>
            Importar {checkedCount} {checkedCount === 1 ? 'lançamento' : 'lançamentos'}
          </Button>
        </div>
      )}
    </div>
  );
}
