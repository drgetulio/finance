'use client';

import React from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { useUI } from '@/lib/state/ui';
import type { AddMode } from '@/lib/state/ui';
import { AddMenu } from './AddMenu';
import { QuickForm } from './QuickForm';
import { PhotoAdd } from './PhotoAdd';
import { ChatAdd } from './ChatAdd';
import { ImportAdd } from './ImportAdd';

const TITLES: Record<AddMode, string> = {
  menu: 'Adicionar',
  form: 'Novo lançamento',
  photo: 'Foto de nota',
  chat: 'Chat e voz',
  import: 'Importar extrato',
};

/** Sheet raiz de todos os fluxos de adição/edição de lançamento */
export function AddSheet() {
  const { addMode, editTx, closeAdd } = useUI();

  const title =
    addMode === null
      ? undefined
      : addMode === 'form' && editTx
        ? 'Editar lançamento'
        : TITLES[addMode];

  return (
    <Sheet open={addMode !== null} onClose={closeAdd} full={addMode !== 'menu'} title={title}>
      {addMode === 'menu' && <AddMenu />}
      {addMode === 'form' && <QuickForm key={editTx?.id ?? 'new'} />}
      {addMode === 'photo' && <PhotoAdd />}
      {addMode === 'chat' && <ChatAdd />}
      {addMode === 'import' && <ImportAdd />}
    </Sheet>
  );
}
