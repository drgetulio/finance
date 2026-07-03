'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Screen } from '@/components/ui/Screen';
import { List, Row } from '@/components/ui/List';
import { MemberDot } from '@/components/ui/Bits';
import { IconSquare } from '@/components/settings/SettingsBits';
import { useData } from '@/lib/state/data';

export default function AjustesPage() {
  const router = useRouter();
  const { mode, me, members, household, signOut } = useData();

  return (
    <Screen title="Ajustes">
      {/* Perfil */}
      <div className="flex items-center gap-3 rounded-ios bg-card p-4 shadow-card">
        <MemberDot member={me} size={44} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{me?.name ?? 'Você'}</div>
          {mode === 'cloud' && household ? (
            <div className="mt-0.5 truncate text-[13px] text-label2">{household.name}</div>
          ) : (
            <span className="mt-0.5 inline-block rounded-full bg-fill px-2 py-0.5 text-[12px] font-medium text-label2">
              Modo local
            </span>
          )}
        </div>
      </div>

      {mode === 'local' && (
        <div
          className="rounded-ios p-4"
          style={{ background: 'color-mix(in srgb, var(--orange) 12%, transparent)' }}
        >
          <p className="text-[15px] font-semibold">Seus dados estão apenas neste aparelho</p>
          <p className="mt-1 text-[13px] leading-snug text-label2">
            Para sincronizar na nuvem e usar em família, configure o Supabase — as
            instruções estão no README.md e em Ajustes → Família.
          </p>
        </div>
      )}

      <List header="Organização">
        <Row
          icon={<IconSquare name="tag" color="var(--orange)" />}
          title="Categorias e orçamentos"
          chevron
          onClick={() => router.push('/ajustes/categorias')}
        />
        <Row
          icon={<IconSquare name="card" color="var(--indigo)" />}
          title="Cartões"
          chevron
          onClick={() => router.push('/ajustes/cartoes')}
        />
        <Row
          icon={<IconSquare name="repeat" color="var(--teal)" />}
          title="Recorrentes e assinaturas"
          chevron
          onClick={() => router.push('/ajustes/recorrentes')}
        />
      </List>

      <List header="Família">
        <Row
          icon={<IconSquare name="users" color="var(--green)" />}
          title="Família"
          subtitle={
            mode === 'cloud'
              ? `${members.length} ${members.length === 1 ? 'membro' : 'membros'}`
              : 'requer modo nuvem'
          }
          chevron
          onClick={() => router.push('/ajustes/familia')}
        />
      </List>

      <List header="Dados e IA">
        <Row
          icon={<IconSquare name="sparkles" color="var(--purple)" />}
          title="Inteligência artificial"
          chevron
          onClick={() => router.push('/ajustes/ia')}
        />
        <Row
          icon={<IconSquare name="download" color="var(--tint)" />}
          title="Exportar dados"
          chevron
          onClick={() => router.push('/ajustes/exportar')}
        />
      </List>

      {mode === 'cloud' && (
        <List>
          <Row
            icon={<IconSquare name="logout" color="var(--red)" />}
            title={<span className="text-red">Sair da conta</span>}
            onClick={() => void signOut()}
          />
        </List>
      )}

      <p className="pb-2 text-center text-[13px] text-label3">Gastos · versão 1.0</p>
    </Screen>
  );
}
