'use client';

import React from 'react';
import { Screen } from '@/components/ui/Screen';
import { List, Row } from '@/components/ui/List';
import { Button } from '@/components/ui/Controls';
import { EmptyState, MemberDot } from '@/components/ui/Bits';
import { Code, SectionTitle, Steps } from '@/components/settings/SettingsBits';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';

export default function FamiliaPage() {
  const { mode, members, household } = useData();
  const { toast } = useUI();

  async function copyCode() {
    if (!household) return;
    try {
      await navigator.clipboard.writeText(household.inviteCode);
      toast('Código copiado');
    } catch {
      toast('Não foi possível copiar');
    }
  }

  if (mode === 'local') {
    return (
      <Screen back={{ href: '/ajustes', label: 'Ajustes' }} title="Família">
        <EmptyState
          icon="👨‍👩‍👧‍👦"
          title="O modo família requer a nuvem"
          body="Com a nuvem configurada, todos da casa lançam e veem os gastos juntos, cada um no seu aparelho."
        />
        <section>
          <SectionTitle>Como ativar</SectionTitle>
          <div className="rounded-ios bg-card p-4 shadow-card">
            <Steps
              steps={[
                <>
                  Crie um projeto gratuito em <Code>supabase.com</Code>.
                </>,
                <>
                  Rode o arquivo <Code>supabase/schema.sql</Code> no SQL Editor do
                  projeto.
                </>,
                <>
                  Preencha <Code>NEXT_PUBLIC_SUPABASE_URL</Code> e{' '}
                  <Code>NEXT_PUBLIC_SUPABASE_ANON_KEY</Code> no{' '}
                  <Code>.env.local</Code> (ou nas variáveis do projeto na Vercel).
                </>,
                <>Reinicie o app (ou republique na Vercel).</>,
              ]}
            />
          </div>
          <div className="px-4 pt-1.5 text-[13px] text-label2">
            O passo a passo completo está no README.md do projeto.
          </div>
        </section>
      </Screen>
    );
  }

  return (
    <Screen back={{ href: '/ajustes', label: 'Ajustes' }} title="Família">
      <div className="rounded-ios bg-card p-4 shadow-card">
        <div className="text-[13px] text-label2">Sua casa</div>
        <div className="mt-0.5 truncate text-[20px] font-bold">
          {household?.name ?? '—'}
        </div>
      </div>

      <section>
        <SectionTitle>Convide sua família</SectionTitle>
        <div className="space-y-3 rounded-ios bg-card p-4 shadow-card">
          <div className="rounded-ios bg-fill p-4 text-center text-[28px] font-bold tracking-widest">
            {household?.inviteCode ?? '—'}
          </div>
          <Button variant="tinted" onClick={() => void copyCode()}>
            Copiar código
          </Button>
          <p className="text-[13px] leading-snug text-label2">
            No aparelho do familiar: instale o app, crie a conta escolhendo{' '}
            <strong>Entrar numa casa</strong> e digite este código.
          </p>
        </div>
      </section>

      <List header="Membros">
        {members.map((m) => (
          <Row
            key={m.id}
            icon={<MemberDot member={m} size={32} />}
            title={
              <>
                {m.name}
                {m.isMe && <span className="text-label2"> (você)</span>}
              </>
            }
          />
        ))}
      </List>
    </Screen>
  );
}
