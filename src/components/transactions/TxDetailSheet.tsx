'use client';

import React, { useEffect, useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Controls';
import { List, Row } from '@/components/ui/List';
import { Icon } from '@/components/ui/Icon';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { formatCents, shortDate } from '@/lib/format';
import { PAYMENT_METHOD_LABELS } from '@/lib/defaults';
import type { Transaction } from '@/lib/types';
import { SOURCE_EMOJI, SOURCE_LABELS } from './filters';

/** Sheet de detalhe de um lançamento, com Editar e Excluir (confirmação inline) */
export function TxDetailSheet({
  tx,
  onClose,
}: {
  tx: Transaction | null;
  onClose: () => void;
}) {
  const { categories, cards, members, removeTransaction } = useData();
  const { openEdit, toast } = useUI();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    setBusy(false);
  }, [tx?.id]);

  if (!tx) return null;

  const isExpense = tx.type === 'expense';
  const category = tx.categoryId
    ? categories.find((c) => c.id === tx.categoryId)
    : undefined;
  const card = tx.cardId ? cards.find((c) => c.id === tx.cardId) : undefined;
  const member = members.find((m) => m.id === tx.memberId);
  const isInstallment = tx.installmentGroup !== null;
  const sourceEmoji = SOURCE_EMOJI[tx.source];

  const handleEdit = () => {
    onClose();
    openEdit(tx);
  };

  const handleDelete = async (wholeGroup: boolean) => {
    setBusy(true);
    try {
      await removeTransaction(tx.id, wholeGroup ? { wholeGroup: true } : undefined);
      toast('Lançamento excluído');
      onClose();
    } catch {
      toast('Não foi possível excluir');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title="Detalhes">
      <div className="space-y-5 pt-2">
        <div className="text-center">
          <div
            className={`tnum text-[40px] font-bold tracking-tight ${
              isExpense ? 'text-red' : 'text-green'
            }`}
          >
            {isExpense ? '−' : '+'}
            {formatCents(tx.amount)}
          </div>
          <div className="mt-1 text-[17px] font-semibold">{tx.description}</div>
          {tx.merchant && tx.merchant !== tx.description && (
            <div className="mt-0.5 text-[15px] text-label2">{tx.merchant}</div>
          )}
        </div>

        <List>
          <Row
            title="Categoria"
            value={category ? `${category.icon} ${category.name}` : 'Sem categoria'}
          />
          <Row title="Data" value={shortDate(tx.date)} />
          {member && <Row title="Membro" value={member.name} />}
          <Row title="Método" value={PAYMENT_METHOD_LABELS[tx.paymentMethod]} />
          {card && <Row title="Cartão" value={card.name} />}
          {tx.installmentNum !== null && tx.installmentTotal !== null && (
            <Row title="Parcela" value={`${tx.installmentNum}/${tx.installmentTotal}`} />
          )}
          <Row
            title="Origem"
            value={
              sourceEmoji
                ? `${sourceEmoji} ${SOURCE_LABELS[tx.source]}`
                : SOURCE_LABELS[tx.source]
            }
          />
        </List>

        {tx.notes && (
          <List header="Notas">
            <div className="px-4 py-3 text-[15px] leading-snug">{tx.notes}</div>
          </List>
        )}

        {!confirmDelete ? (
          <div className="space-y-2.5">
            <Button variant="tinted" onClick={handleEdit}>
              <Icon name="pencil" size={18} strokeWidth={2.2} />
              Editar
            </Button>
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={18} strokeWidth={2.2} />
              Excluir
            </Button>
          </div>
        ) : isInstallment ? (
          <div className="space-y-2.5">
            <p className="text-center text-[14px] text-label2">
              Este lançamento faz parte de uma compra parcelada.
            </p>
            <Button variant="danger" loading={busy} onClick={() => handleDelete(false)}>
              Excluir só esta parcela
            </Button>
            <Button variant="danger" loading={busy} onClick={() => handleDelete(true)}>
              Excluir todas as parcelas
            </Button>
            <Button variant="gray" disabled={busy} onClick={() => setConfirmDelete(false)}>
              Cancelar
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-center text-[14px] text-label2">
              Excluir este lançamento? Essa ação não pode ser desfeita.
            </p>
            <Button variant="danger" loading={busy} onClick={() => handleDelete(false)}>
              Excluir lançamento
            </Button>
            <Button variant="gray" disabled={busy} onClick={() => setConfirmDelete(false)}>
              Cancelar
            </Button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
