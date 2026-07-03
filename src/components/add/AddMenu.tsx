'use client';

import React from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useUI } from '@/lib/state/ui';
import type { AddMode } from '@/lib/state/ui';

const ITEMS: { mode: AddMode; icon: IconName; label: string; desc: string }[] = [
  { mode: 'form', icon: 'pencil', label: 'Formulário', desc: 'Digite os dados você mesmo' },
  { mode: 'photo', icon: 'camera', label: 'Foto de nota', desc: 'A IA lê o comprovante' },
  { mode: 'chat', icon: 'chat', label: 'Chat e voz', desc: 'Descreva falando ou por texto' },
  { mode: 'import', icon: 'upload', label: 'Importar extrato', desc: 'CSV ou OFX do seu banco' },
];

/** Grade 2×2 com os quatro jeitos de adicionar um lançamento */
export function AddMenu() {
  const { openAdd } = useUI();
  return (
    <div className="grid grid-cols-2 gap-3 pb-2 pt-1">
      {ITEMS.map((item) => (
        <button
          key={item.mode}
          type="button"
          onClick={() => openAdd(item.mode)}
          className="press flex flex-col items-start gap-3 rounded-ios bg-card p-4 text-left shadow-card"
        >
          <div className="bg-tint-soft flex h-11 w-11 items-center justify-center rounded-full text-tint">
            <Icon name={item.icon} size={22} />
          </div>
          <div>
            <div className="text-[16px] font-semibold leading-tight">{item.label}</div>
            <div className="mt-0.5 text-[13px] leading-snug text-label2">{item.desc}</div>
          </div>
        </button>
      ))}
    </div>
  );
}
