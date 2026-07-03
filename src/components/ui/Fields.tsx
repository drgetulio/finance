'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatCents } from '@/lib/format';
import { Icon } from './Icon';

/** Linha de formulário dentro de <List>: rótulo à esquerda, controle à direita */
export function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-[46px] items-center gap-3 px-4 py-2.5">
      <span className="w-[38%] shrink-0 text-[16px]">{label}</span>
      <div className="flex min-w-0 flex-1 items-center justify-end">{children}</div>
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full bg-transparent text-right text-[16px] placeholder:text-label3 ${props.className ?? ''}`}
    />
  );
}

interface ParsedOption {
  value: string;
  label: string;
}

/** Extrai as <option> dos children (mantém a API antiga baseada em <select>) */
function parseOptions(children: React.ReactNode): ParsedOption[] {
  const out: ParsedOption[] = [];
  const walk = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (!child || typeof child === 'boolean') return;
      if (React.isValidElement(child)) {
        if (child.type === 'option') {
          const props = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
          const label = String(props.children ?? '');
          const value = props.value !== undefined ? String(props.value) : label;
          out.push({ value, label });
        } else {
          walk((child.props as { children?: React.ReactNode }).children);
        }
      }
    });
  };
  walk(children);
  return out;
}

const MENU_MAX_HEIGHT = 316;
const MENU_GAP = 6;

/**
 * Seletor estilo iOS (pull-down menu): botão com o valor atual e chevrons,
 * abrindo um menu flutuante com desfoque, cantos arredondados e marca ✓.
 * Aceita <option> como children — mesma API de um <select> nativo.
 */
export function SelectInput({
  value,
  onChange,
  children,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  const options = useMemo(() => parseOptions(children), [children]);
  const selected = options.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ right: number; top?: number; bottom?: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  function openMenu() {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const right = Math.max(8, window.innerWidth - rect.right);
    const estHeight = Math.min(options.length * 45 + 12, MENU_MAX_HEIGHT);
    // abre para baixo; se não couber, abre para cima
    if (rect.bottom + MENU_GAP + estHeight <= window.innerHeight - 8) {
      setPos({ right, top: rect.bottom + MENU_GAP });
    } else {
      setPos({ right, bottom: window.innerHeight - rect.top + MENU_GAP });
    }
    setOpen(true);
  }

  // Fecha com Escape e centraliza a opção selecionada
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const sel = menuRef.current?.querySelector('[aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: 'center' });
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={openMenu}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`press flex max-w-full items-center justify-end gap-1 text-[16px] text-tint ${className ?? ''}`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <svg
          width="11"
          height="16"
          viewBox="0 0 11 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-label3"
          aria-hidden
        >
          <path d="M2 6l3.5-3.5L9 6M2 10l3.5 3.5L9 10" />
        </svg>
      </button>
      {open &&
        pos &&
        createPortal(
          <div className="fixed inset-0 z-[100]" onClick={() => setOpen(false)}>
            <div
              ref={menuRef}
              role="listbox"
              onClick={(e) => e.stopPropagation()}
              className="blur-bar anim-menu absolute min-w-[190px] max-w-[300px] overflow-y-auto rounded-[13px] border border-sep py-1 shadow-[0_10px_40px_rgba(0,0,0,0.22)]"
              style={{
                right: pos.right,
                top: pos.top,
                bottom: pos.bottom,
                maxHeight: MENU_MAX_HEIGHT,
                transformOrigin: pos.top !== undefined ? 'top right' : 'bottom right',
              }}
            >
              {options.map((o, i) => {
                const isSel = o.value === value;
                return (
                  <button
                    key={`${o.value}-${i}`}
                    type="button"
                    role="option"
                    aria-selected={isSel}
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 px-3 py-[10px] text-left text-[16px] active:bg-fill ${
                      i > 0 ? 'border-t border-sep' : ''
                    }`}
                  >
                    <span className="flex w-5 shrink-0 items-center justify-center text-label">
                      {isSel && <Icon name="check" size={15} strokeWidth={2.6} />}
                    </span>
                    <span className={`flex-1 whitespace-nowrap pr-2 ${isSel ? 'font-semibold' : ''}`}>
                      {o.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export function DateInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <input
      type="date"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-transparent text-right text-[16px] text-tint"
    />
  );
}

/**
 * Campo de valor grande estilo app de banco: digite dígitos e os centavos
 * deslocam ("5" → R$ 0,05 ; "5490" → R$ 54,90).
 */
export function AmountInput({
  value,
  onChange,
  color,
  autoFocus,
}: {
  value: number;
  onChange: (cents: number) => void;
  color?: string;
  autoFocus?: boolean;
}) {
  return (
    <input
      inputMode="numeric"
      autoFocus={autoFocus}
      value={formatCents(value)}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '');
        onChange(digits ? Math.min(parseInt(digits, 10), 999999999) : 0);
      }}
      aria-label="Valor"
      className="tnum w-full bg-transparent text-center text-[44px] font-bold tracking-tight"
      style={color ? { color } : undefined}
    />
  );
}
