'use client';

import React, { useState } from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Controls';
import { CATEGORY_EMOJIS, PALETTE } from '@/lib/defaults';

/** Quadradinho colorido com ícone, estilo Ajustes do iOS */
export function IconSquare({ name, color }: { name: IconName; color: string }) {
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-white"
      style={{ background: color }}
    >
      <Icon name={name} size={18} strokeWidth={2.1} />
    </div>
  );
}

/** Cabeçalho de seção fora de <List> (mesmo estilo do header interno) */
export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-label2">
      {children}
    </h3>
  );
}

/** Paleta de cores em bolinhas; a selecionada ganha um anel */
export function ColorDots({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      {PALETTE.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`Cor ${c}`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          className="press h-8 w-8 shrink-0 rounded-full"
          style={{
            background: c,
            boxShadow:
              value === c ? `0 0 0 2px var(--card), 0 0 0 4.5px ${c}` : undefined,
          }}
        />
      ))}
    </div>
  );
}

/** Grade de emojis para o ícone da categoria (8 por linha) */
export function EmojiGrid({
  value,
  onChange,
}: {
  value: string;
  onChange: (emoji: string) => void;
}) {
  return (
    <div className="grid grid-cols-8 gap-1">
      {CATEGORY_EMOJIS.map((e) => (
        <button
          key={e}
          type="button"
          aria-label={`Emoji ${e}`}
          aria-pressed={value === e}
          onClick={() => onChange(e)}
          className={`flex h-9 items-center justify-center rounded-[10px] text-[20px] ${
            value === e ? 'bg-fill outline outline-2 outline-tint' : ''
          }`}
        >
          <span aria-hidden>{e}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Botão de excluir com confirmação inline: o primeiro toque mostra o aviso
 * e os botões Cancelar / Excluir.
 */
export function DeleteConfirm({
  label = 'Excluir',
  message,
  onConfirm,
}: {
  label?: string;
  message: string;
  onConfirm: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <Button variant="danger" onClick={() => setConfirming(true)}>
        {label}
      </Button>
    );
  }
  return (
    <div className="space-y-3 rounded-ios bg-red-soft p-4">
      <p className="text-center text-[14px] leading-snug">{message}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="gray" onClick={() => setConfirming(false)}>
          Cancelar
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          Excluir
        </Button>
      </div>
    </div>
  );
}

/** Lista numerada de passos (cards de instruções) */
export function Steps({ steps }: { steps: React.ReactNode[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tint-soft text-[13px] font-semibold text-tint">
            {i + 1}
          </span>
          <span className="min-w-0 text-[14px] leading-snug">{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** Código/variável destacada dentro de textos de instrução */
export function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="break-all rounded bg-fill px-1 py-0.5 text-[12px]">{children}</code>
  );
}
