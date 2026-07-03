import React from 'react';
import type { Category, Member } from '@/lib/types';

export function ProgressBar({ fraction, color }: { fraction: number; color?: string }) {
  const pct = Math.min(Math.max(fraction, 0), 1) * 100;
  const over = fraction > 1;
  return (
    <div className="h-[6px] w-full overflow-hidden rounded-full bg-fill">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${pct}%`, background: over ? 'var(--red)' : (color ?? 'var(--tint)') }}
      />
    </div>
  );
}

/** Círculo colorido com o emoji da categoria */
export function CategoryBadge({
  category,
  size = 38,
}: {
  category?: Category | null;
  size?: number;
}) {
  const color = category?.color ?? '#8E8E93';
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `color-mix(in srgb, ${color} 20%, transparent)`,
        fontSize: Math.round(size * 0.5),
      }}
    >
      <span aria-hidden>{category?.icon ?? '📦'}</span>
    </div>
  );
}

/** Bolinha com a inicial do membro da família */
export function MemberDot({ member, size = 22 }: { member?: Member | null; size?: number }) {
  if (!member) return null;
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: member.color, fontSize: size * 0.55 }}
      title={member.name}
    >
      {member.name.charAt(0).toUpperCase()}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: string;
  title: string;
  body?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center py-14 text-center">
      <div className="text-[44px]">{icon}</div>
      <h3 className="mt-3 text-[17px] font-semibold">{title}</h3>
      {body && <p className="mx-auto mt-1 max-w-[280px] text-[15px] text-label2">{body}</p>}
      {children && <div className="mt-4 w-full max-w-[280px]">{children}</div>}
    </div>
  );
}
