'use client';

import React from 'react';
import type { AiTxDraft, NewTxInput, TxSource } from '@/lib/types';
import { Button } from '@/components/ui/Controls';
import { useUI } from '@/lib/state/ui';

/** Mensagem amigável quando a chave da IA não está configurada (usada no chat) */
export const AI_UNAVAILABLE_TEXT =
  'A IA não está configurada. Para ativar, defina a variável de ambiente ANTHROPIC_API_KEY no servidor e reinicie o app — veja Ajustes → Inteligência artificial. Enquanto isso, você pode adicionar pelo formulário.';

/** Converte o rascunho da IA em entrada do formulário/addMany */
export function draftToInput(draft: AiTxDraft, source: TxSource): NewTxInput {
  return {
    type: draft.type,
    amount: draft.amount,
    description: draft.description,
    merchant: draft.merchant,
    date: draft.date,
    categoryId: draft.categoryId,
    cardId: draft.cardId,
    paymentMethod: draft.paymentMethod,
    installments: draft.installments > 1 ? draft.installments : undefined,
    notes: null,
    source,
  };
}

/** Card amigável de "IA não configurada" com atalho para o formulário manual */
export function AiUnavailableCard() {
  const { openAdd } = useUI();
  return (
    <div className="rounded-ios bg-card p-5 text-center shadow-card">
      <div className="text-[40px]" aria-hidden>
        🔑
      </div>
      <h3 className="mt-2 text-[17px] font-semibold">A IA não está configurada</h3>
      <p className="mt-1 text-[14px] leading-snug text-label2">
        Para usar os recursos inteligentes, defina a variável de ambiente{' '}
        <code className="rounded bg-fill px-1 py-0.5 text-[12px]">ANTHROPIC_API_KEY</code> no
        servidor e reinicie o app. Saiba mais em Ajustes → Inteligência artificial.
      </p>
      <Button variant="tinted" onClick={() => openAdd('form')} className="mt-4">
        Preencher manualmente
      </Button>
    </div>
  );
}
