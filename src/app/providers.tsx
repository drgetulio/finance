'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { DataProvider, useData } from '@/lib/state/data';
import { UIProvider } from '@/lib/state/ui';

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3">
      <div className="flex h-20 w-20 items-center justify-center rounded-[22px] bg-tint text-[40px] shadow-lg">
        <span aria-hidden>💸</span>
      </div>
      <div className="text-[22px] font-bold tracking-tight">Gastos</div>
      <div className="mt-2 h-5 w-5 animate-spin rounded-full border-2 border-tint border-t-transparent" />
    </div>
  );
}

/** Redireciona para /login quando necessário (modo nuvem) e segura splash até os dados carregarem */
function Gate({ children }: { children: React.ReactNode }) {
  const { authState, ready } = useData();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (authState === 'signedOut' && pathname !== '/login') router.replace('/login');
    // Só sai do /login quando os dados carregaram (ou seja, o profile já existe) —
    // durante o cadastro a página de login ainda pode estar criando a casa via RPC.
    if (authState === 'ready' && ready && pathname === '/login') router.replace('/');
  }, [authState, ready, pathname, router]);

  if (authState === 'loading') return <Splash />;
  if (authState === 'signedOut') {
    return pathname === '/login' ? <>{children}</> : <Splash />;
  }
  if (!ready && pathname !== '/login') return <Splash />;
  return <>{children}</>;
}

function SWRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <DataProvider>
      <UIProvider>
        <Gate>{children}</Gate>
        <SWRegister />
      </UIProvider>
    </DataProvider>
  );
}
