'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './Icon';
import { useUI } from '@/lib/state/ui';

const TABS: ({ href: string; icon: IconName; label: string } | null)[] = [
  { href: '/', icon: 'home', label: 'Início' },
  { href: '/lancamentos', icon: 'list', label: 'Lançamentos' },
  null, // botão central de adicionar
  { href: '/relatorios', icon: 'chart', label: 'Relatórios' },
  { href: '/ajustes', icon: 'gear', label: 'Ajustes' },
];

export function TabBar() {
  const pathname = usePathname();
  const { openAdd } = useUI();
  return (
    <nav className="blur-bar no-print fixed inset-x-0 bottom-0 z-[60] border-t border-sep">
      <div className="pb-safe mx-auto grid max-w-md grid-cols-5 items-center">
        {TABS.map((t) =>
          t === null ? (
            <div key="add" className="flex justify-center">
              <button
                type="button"
                aria-label="Adicionar lançamento"
                onClick={() => openAdd('menu')}
                className="press -mt-6 flex h-[54px] w-[54px] items-center justify-center rounded-full bg-tint text-white shadow-lg"
              >
                <Icon name="plus" size={26} strokeWidth={2.6} />
              </button>
            </div>
          ) : (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-col items-center gap-0.5 py-1.5 ${
                (t.href === '/' ? pathname === '/' : pathname.startsWith(t.href))
                  ? 'text-tint'
                  : 'text-label2'
              }`}
            >
              <Icon name={t.icon} size={24} />
              <span className="text-[10px] font-medium">{t.label}</span>
            </Link>
          )
        )}
      </div>
    </nav>
  );
}
