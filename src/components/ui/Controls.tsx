'use client';

import React from 'react';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      className={`grid gap-0.5 rounded-[10px] bg-fill p-0.5 ${className ?? ''}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
      role="tablist"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-[8px] px-2 py-1.5 text-[14px] transition-all ${
            value === o.value ? 'bg-card font-semibold shadow-sm' : 'text-label2'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div
      className={`h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent ${className ?? ''}`}
      role="status"
      aria-label="Carregando"
    />
  );
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  loading,
  type = 'button',
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'tinted' | 'danger' | 'plain' | 'gray';
  disabled?: boolean;
  loading?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  const styles: Record<string, string> = {
    primary: 'bg-tint text-white',
    tinted: 'bg-tint-soft text-tint',
    danger: 'bg-red-soft text-red',
    plain: 'text-tint bg-transparent',
    gray: 'bg-fill text-label',
  };
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`press flex h-[50px] w-full items-center justify-center gap-2 rounded-ios-sm text-[17px] font-semibold disabled:opacity-40 ${styles[variant]} ${className ?? ''}`}
    >
      {loading ? <Spinner /> : children}
    </button>
  );
}

/** Switch estilo iOS */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  /** Nome acessível do controle (leitores de tela) */
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors"
      style={{ background: checked ? 'var(--green)' : 'var(--fill2)' }}
    >
      <span
        className="absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-all"
        style={{ left: checked ? 22 : 2 }}
      />
    </button>
  );
}
