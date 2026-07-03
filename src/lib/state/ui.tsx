'use client';

import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { Transaction } from '../types';

export type AddMode = 'menu' | 'form' | 'photo' | 'chat' | 'import';

export interface UIApi {
  /** Fluxo de adição aberto (null = fechado) */
  addMode: AddMode | null;
  /** Transação em edição (abre o formulário preenchido) */
  editTx: Transaction | null;
  openAdd(mode?: AddMode): void;
  openEdit(tx: Transaction): void;
  closeAdd(): void;
  toast(message: string): void;
}

const UIContext = createContext<UIApi | null>(null);

export function useUI(): UIApi {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI deve ser usado dentro de <UIProvider>');
  return ctx;
}

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [addMode, setAddMode] = useState<AddMode | null>(null);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openAdd = useCallback((mode: AddMode = 'menu') => {
    setEditTx(null);
    setAddMode(mode);
  }, []);

  const openEdit = useCallback((tx: Transaction) => {
    setEditTx(tx);
    setAddMode('form');
  }, []);

  const closeAdd = useCallback(() => {
    setAddMode(null);
    setEditTx(null);
  }, []);

  const toast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  return (
    <UIContext.Provider value={{ addMode, editTx, openAdd, openEdit, closeAdd, toast }}>
      {children}
      {toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 z-[90] flex justify-center px-6 no-print">
          <div className="anim-toast flex items-center gap-2 rounded-full bg-label px-5 py-3 text-[15px] font-medium text-sysbg shadow-lg">
            <span aria-hidden>✓</span>
            {toastMsg}
          </div>
        </div>
      )}
    </UIContext.Provider>
  );
}
