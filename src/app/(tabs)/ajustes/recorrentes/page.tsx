'use client';

import React, { useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { List } from '@/components/ui/List';
import { Sheet } from '@/components/ui/Sheet';
import { Button, SegmentedControl, Switch } from '@/components/ui/Controls';
import { FieldRow, SelectInput, TextInput } from '@/components/ui/Fields';
import { DeleteConfirm } from '@/components/settings/SettingsBits';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { formatCents, parseAmount, uid } from '@/lib/format';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@/lib/defaults';
import type { PaymentMethod, Recurring, TxType } from '@/lib/types';

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

export default function RecorrentesPage() {
  const { recurrings, categories, saveRecurring } = useData();
  const [editing, setEditing] = useState<Recurring | 'new' | null>(null);

  const sorted = [...recurrings].sort((a, b) =>
    a.day === b.day ? a.description.localeCompare(b.description) : a.day - b.day
  );

  return (
    <Screen back={{ href: '/ajustes', label: 'Ajustes' }} title="Recorrentes">
      <div className="space-y-3">
        <List footer="Lançadas automaticamente todo mês no dia marcado.">
          {sorted.length === 0 ? (
            <div className="px-4 py-4 text-[14px] text-label2">
              Nenhuma recorrência. Cadastre aluguel, assinaturas e salário para
              lançá-los sozinhos.
            </div>
          ) : (
            sorted.map((r) => {
              const cat = categories.find((c) => c.id === r.categoryId);
              return (
                <div key={r.id} className="flex min-h-[46px] items-center gap-3 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setEditing(r)}
                    className="press min-w-0 flex-1 text-left"
                  >
                    <div className={`truncate text-[16px] leading-tight ${r.active ? '' : 'text-label2'}`}>
                      {r.description}
                    </div>
                    <div className="mt-0.5 truncate text-[13px] text-label2">
                      todo dia {r.day} · {formatCents(r.amount)}
                      {cat ? ` · ${cat.name}` : ''}
                    </div>
                  </button>
                  <Switch
                    label={`Recorrência ${r.description} ativa`}
                    checked={r.active}
                    onChange={() => void saveRecurring({ ...r, active: !r.active })}
                  />
                </div>
              );
            })
          )}
        </List>
        <Button variant="tinted" onClick={() => setEditing('new')}>
          Nova recorrência
        </Button>
      </div>

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Nova recorrência' : 'Editar recorrência'}
      >
        {editing !== null && (
          <RecurringForm
            key={editing === 'new' ? 'new' : editing.id}
            recurring={editing === 'new' ? null : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Sheet>
    </Screen>
  );
}

function RecurringForm({
  recurring,
  onDone,
}: {
  recurring: Recurring | null;
  onDone: () => void;
}) {
  const { categories, cards, saveRecurring, removeRecurring } = useData();
  const { toast } = useUI();

  const [type, setType] = useState<TxType>(recurring?.type ?? 'expense');
  const [description, setDescription] = useState(recurring?.description ?? '');
  const [amountText, setAmountText] = useState(
    recurring ? (recurring.amount / 100).toFixed(2).replace('.', ',') : ''
  );
  const [categoryId, setCategoryId] = useState(recurring?.categoryId ?? '');
  const [day, setDay] = useState(recurring?.day ?? 1);
  const [method, setMethod] = useState<PaymentMethod>(recurring?.paymentMethod ?? 'pix');
  const [cardId, setCardId] = useState(recurring?.cardId ?? cards[0]?.id ?? '');
  const [saving, setSaving] = useState(false);

  const amount = parseAmount(amountText);
  const typeCategories = categories.filter((c) => c.type === type);

  function changeType(t: TxType) {
    setType(t);
    const cat = categories.find((c) => c.id === categoryId);
    if (cat && cat.type !== t) setCategoryId('');
  }

  async function save() {
    if (!description.trim() || amount <= 0 || saving) return;
    setSaving(true);
    try {
      await saveRecurring({
        id: recurring?.id ?? uid(),
        description: description.trim(),
        amount,
        type,
        categoryId: categoryId || null,
        day,
        paymentMethod: method,
        cardId: method === 'credit' ? cardId || null : null,
        active: recurring?.active ?? true,
      });
      toast(recurring ? 'Recorrência atualizada' : 'Recorrência criada');
      onDone();
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!recurring) return;
    await removeRecurring(recurring.id);
    toast('Recorrência excluída');
    onDone();
  }

  return (
    <div className="space-y-6 pt-2">
      <SegmentedControl<TxType>
        options={[
          { value: 'expense', label: 'Despesa' },
          { value: 'income', label: 'Receita' },
        ]}
        value={type}
        onChange={changeType}
      />

      <List footer={amount > 0 ? `Valor: ${formatCents(amount)}` : undefined}>
        <FieldRow label="Descrição">
          <TextInput
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: Aluguel"
            autoFocus={!recurring}
          />
        </FieldRow>
        <FieldRow label="Valor">
          <TextInput
            inputMode="decimal"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            placeholder="0,00"
          />
        </FieldRow>
        <FieldRow label="Categoria">
          <SelectInput value={categoryId} onChange={setCategoryId}>
            <option value="">Sem categoria</option>
            {typeCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </SelectInput>
        </FieldRow>
        <FieldRow label="Dia do mês">
          <SelectInput value={String(day)} onChange={(v) => setDay(Number(v))}>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                Dia {d}
              </option>
            ))}
          </SelectInput>
        </FieldRow>
        <FieldRow label="Método">
          <SelectInput value={method} onChange={(v) => setMethod(v as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </SelectInput>
        </FieldRow>
        {method === 'credit' && (
          <FieldRow label="Cartão">
            <SelectInput value={cardId} onChange={setCardId}>
              <option value="">Sem cartão</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </FieldRow>
        )}
      </List>

      <div className="space-y-3">
        <Button onClick={save} disabled={!description.trim() || amount <= 0} loading={saving}>
          Salvar
        </Button>
        {recurring && (
          <DeleteConfirm
            label="Excluir recorrência"
            message="Excluir esta recorrência? Os lançamentos já criados serão mantidos."
            onConfirm={() => void remove()}
          />
        )}
      </div>
    </div>
  );
}
