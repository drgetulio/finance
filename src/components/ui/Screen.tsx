'use client';

import React from 'react';
import Link from 'next/link';
import { Icon } from './Icon';

/** Container de página com título grande estilo iOS */
export function Screen({
  title,
  subtitle,
  right,
  back,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  back?: { href: string; label?: string };
  children: React.ReactNode;
}) {
  return (
    <div className="pt-safe mx-auto w-full max-w-md px-4 pb-36">
      <header className="pb-4 pt-4">
        {back && (
          <Link
            href={back.href}
            className="press -ml-1.5 mb-1 inline-flex items-center gap-0.5 text-[17px] text-tint"
          >
            <Icon name="chevronLeft" size={20} strokeWidth={2.4} />
            {back.label ?? 'Voltar'}
          </Link>
        )}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-[34px] font-bold leading-tight tracking-tight">{title}</h1>
            {subtitle && <p className="mt-0.5 text-[15px] text-label2">{subtitle}</p>}
          </div>
          {right && <div className="shrink-0 pb-1">{right}</div>}
        </div>
      </header>
      <div className="space-y-6">{children}</div>
    </div>
  );
}
