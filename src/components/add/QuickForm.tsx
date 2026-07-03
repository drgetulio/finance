'use client';

import React, { useMemo, useState } from 'react';
import type { NewTxInput, PaymentMethod, TxType } from '@/lib/types';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { formatCents, todayISO } from '@/lib/format';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@/lib/defaults';
import { Button, SegmentedControl } from '@/components/ui/Controls';
import { List } from '@/components/ui/List';
import { AmountInput, DateInput, FieldRow, SelectInput, TextInput } from '@/components/ui/Fields';
import { CategoryBadge } from '@/components/ui/Bits';

const INSTALLMENT_OPTIONS = Array.from({ length: 24 }, (_, i) => i + 1);

/**
 * Formulário rápido de lançamento. Sem `editTx` no contexto, cria;
 * com `editTx`, edita a transação preservando os campos estruturais.
 */
export function QuickForm({ initial }: { initial?: Partial<NewTxInput> }) {
  const { categories, cards, addTransaction, updateTransaction } = useData();
  const { editTx, closeAdd, toast } = useUI();
  const editing = editTx !== null;

  const [type, setType] = useState<TxType>(editTx?.type ?? initial?.type ?? 'expense');
  const [amount, setAmount] = useState<number>(editTx?.amount ?? initial?.amount ?? 0);
  const [description, setDescription] = useState<string>(
    editTx?.description ?? initial?.description ?? ''
  );
  const [merchant, setMerchant] = useState<string>(editTx?.merchant ?? initial?.merchant ?? '');
  const [date, setDate] = useState<string>(editTx?.date ?? initial?.date ?? todayISO());
  const [categoryId, setCategoryId] = useState<string | null>(
    editTx?.categoryId ?? initial?.categoryId ?? null
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    editTx?.paymentMethod ?? initial?.paymentMethod ?? 'pix'
  );
  // Na edição, respeita o cartão da transação (inclusive "sem cartão") —
  // sem fallback silencioso para o primeiro cartão da lista
  const [cardId, setCardId] = useState<string>(
    editTx ? (editTx.cardId ?? '') : (initial?.cardId ?? cards[0]?.id ?? '')
  );
  const [installments, setInstallments] = useState<number>(
    initial?.installments && initial.installments > 1 ? Math.min(initial.installments, 24) : 1
  );
  const [notes, setNotes] = useState<string>(editTx?.notes ?? initial?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const cats = useMemo(() => categories.filter((c) => c.type === type), [categories, type]);
  const valid = amount > 0 && description.trim().length > 0;

  function changeType(t: TxType) {
    setType(t);
    const cat = categories.find((c) => c.id === categoryId);
    if (cat && cat.type !== t) setCategoryId(null);
  }

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    try {
      const common = {
        type,
        amount,
        description: description.trim(),
        merchant: merchant.trim() ? merchant.trim() : null,
        date,
        categoryId,
        cardId: paymentMethod === 'credit' ? (cardId ? cardId : null) : null,
        paymentMethod,
        notes: notes.trim() ? notes.trim() : null,
      };
      if (editing && editTx) {
        // preserva id/memberId/source/parcelas/recorrência/createdAt
        await updateTransaction({ ...editTx, ...common });
        toast('Lançamento atualizado');
      } else {
        await addTransaction({
          ...common,
          installments: paymentMethod === 'credit' ? installments : undefined,
          source: initial?.source ?? 'manual',
        });
        toast('Lançamento salvo');
      }
      closeAdd();
    } catch {
      toast('Não foi possível salvar');
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 pb-2 pt-1">
      <SegmentedControl<TxType>
        options={[
          { value: 'expense', label: 'Despesa' },
          { value: 'income', label: 'Receita' },
        ]}
        value={type}
        onChange={changeType}
      />

      <div className="py-1">
        <AmountInput
          value={amount}
          onChange={setAmount}
          color={type === 'expense' ? 'var(--red)' : 'var(--green)'}
          autoFocus={!editing && !initial}
        />
      </div>

      <div>
        <h3 className="px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-label2">
          Categoria
        </h3>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-0.5">
          {cats.map((c) => {
            const sel = categoryId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryId(sel ? null : c.id)}
                className="press flex shrink-0 items-center gap-1.5 rounded-full bg-card py-1.5 pl-1.5 pr-3 shadow-card"
                style={sel ? { boxShadow: '0 0 0 2px var(--tint)' } : undefined}
                aria-pressed={sel}
              >
                <CategoryBadge category={c} size={26} />
                <span className={`whitespace-nowrap text-[14px] ${sel ? 'font-semibold' : ''}`}>
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <List>
        <FieldRow label="Descrição">
          <TextInput
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: Almoço"
          />
        </FieldRow>
        <FieldRow label="Estabelecimento">
          <TextInput
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="Opcional"
          />
        </FieldRow>
        <FieldRow label="Data">
          <DateInput value={date} onChange={setDate} />
        </FieldRow>
        <FieldRow label="Pagamento">
          <SelectInput value={paymentMethod} onChange={(v) => setPaymentMethod(v as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </SelectInput>
        </FieldRow>
        {paymentMethod === 'credit' && (
          <FieldRow label="Cartão">
            <SelectInput value={cardId} onChange={setCardId}>
              {(cards.length === 0 || cardId === '') && <option value="">Sem cartão</option>}
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </FieldRow>
        )}
        {!editing && paymentMethod === 'credit' && (
          <FieldRow label="Parcelas">
            <SelectInput value={String(installments)} onChange={(v) => setInstallments(Number(v))}>
              {INSTALLMENT_OPTIONS.map((n) => {
                // mesma divisão de expandInput: o resto vai para a 1ª parcela
                const per = Math.floor(amount / n);
                const rest = amount - per * n;
                const label =
                  amount <= 0
                    ? `${n}x`
                    : rest > 0
                      ? `${n}x de ${formatCents(per)} (1ª de ${formatCents(per + rest)})`
                      : `${n}x de ${formatCents(per)}`;
                return (
                  <option key={n} value={n}>
                    {label}
                  </option>
                );
              })}
            </SelectInput>
          </FieldRow>
        )}
        <FieldRow label="Notas">
          <TextInput
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Opcional"
          />
        </FieldRow>
      </List>

      <Button onClick={save} disabled={!valid} loading={saving}>
        {editing ? 'Salvar alterações' : 'Salvar'}
      </Button>
    </div>
  );
}
