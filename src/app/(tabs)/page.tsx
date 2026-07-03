'use client';

import React from 'react';
import { Screen } from '@/components/ui/Screen';
import { EmptyState } from '@/components/ui/Bits';
import { Button, Spinner } from '@/components/ui/Controls';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { currentMonthKey, monthLabel } from '@/lib/format';
import { HeroCard } from '@/components/dashboard/HeroCard';
import { BudgetsSection } from '@/components/dashboard/BudgetsSection';
import { InvoicesSection } from '@/components/dashboard/InvoicesSection';
import { RecentTransactions } from '@/components/dashboard/RecentTransactions';

export default function HomePage() {
  const { ready, transactions } = useData();
  const { openAdd } = useUI();
  const mk = currentMonthKey();

  return (
    <Screen title="Início" subtitle={monthLabel(mk)}>
      {!ready ? (
        <div className="flex justify-center py-20 text-label3">
          <Spinner />
        </div>
      ) : transactions.length === 0 ? (
        <>
          <HeroCard />
          <EmptyState
            icon="🧾"
            title="Nenhum lançamento ainda"
            body="Registre seu primeiro gasto ou receita e acompanhe o resumo do mês por aqui."
          >
            <Button onClick={() => openAdd('menu')}>Adicionar lançamento</Button>
          </EmptyState>
        </>
      ) : (
        <>
          <HeroCard />
          <BudgetsSection />
          <InvoicesSection />
          <RecentTransactions />
        </>
      )}
    </Screen>
  );
}
