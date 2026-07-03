import React from 'react';
import { Icon } from './Icon';

/** Grupo de lista "inset" estilo iOS (Ajustes) */
export function List({
  header,
  footer,
  children,
  className,
}: {
  header?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      {header && (
        <h3 className="px-4 pb-1.5 text-[13px] font-medium uppercase tracking-wide text-label2">
          {header}
        </h3>
      )}
      <div className="divide-y divide-sep overflow-hidden rounded-ios bg-card shadow-card">
        {children}
      </div>
      {footer && <div className="px-4 pt-1.5 text-[13px] text-label2">{footer}</div>}
    </section>
  );
}

/** Linha de lista. Com onClick vira botão com feedback de toque. */
export function Row({
  icon,
  title,
  subtitle,
  value,
  valueClass,
  chevron,
  onClick,
  right,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  value?: React.ReactNode;
  valueClass?: string;
  chevron?: boolean;
  onClick?: () => void;
  right?: React.ReactNode;
}) {
  const content = (
    <>
      {icon && <div className="shrink-0">{icon}</div>}
      <div className="min-w-0 flex-1 text-left">
        <div className="truncate text-[16px] leading-tight">{title}</div>
        {subtitle && <div className="mt-0.5 truncate text-[13px] text-label2">{subtitle}</div>}
      </div>
      {value !== undefined && (
        <div className={`tnum shrink-0 text-[16px] ${valueClass ?? 'text-label2'}`}>{value}</div>
      )}
      {right}
      {chevron && (
        <Icon name="chevronRight" size={15} strokeWidth={2.6} className="shrink-0 text-label3" />
      )}
    </>
  );
  const cls = 'flex min-h-[46px] w-full items-center gap-3 px-4 py-2.5';
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${cls} press`}>
        {content}
      </button>
    );
  }
  return <div className={cls}>{content}</div>;
}
