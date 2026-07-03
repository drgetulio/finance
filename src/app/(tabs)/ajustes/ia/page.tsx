'use client';

import React, { useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { List, Row } from '@/components/ui/List';
import { Button } from '@/components/ui/Controls';
import { Code, SectionTitle, Steps } from '@/components/settings/SettingsBits';
import { useData } from '@/lib/state/data';
import { aiParse } from '@/lib/ai';
import { todayISO } from '@/lib/format';

type TestResult =
  | { kind: 'ok' }
  | { kind: 'no_key' }
  | { kind: 'error'; message: string };

export default function IaPage() {
  const { categories, cards } = useData();
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  async function test() {
    setTesting(true);
    setResult(null);
    try {
      const res = await aiParse({
        text: 'café 12 reais hoje',
        categories: categories.map((c) => ({ id: c.id, name: c.name, type: c.type })),
        cards: cards.map((c) => ({ id: c.id, name: c.name })),
        today: todayISO(),
      });
      if (res.ok && res.txs && res.txs.length > 0) {
        setResult({ kind: 'ok' });
      } else if (res.error === 'no_key') {
        setResult({ kind: 'no_key' });
      } else {
        setResult({
          kind: 'error',
          message: res.error ?? res.reply ?? 'Resposta inesperada da IA.',
        });
      }
    } catch (err) {
      setResult({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Falha ao conectar com o servidor.',
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <Screen back={{ href: '/ajustes', label: 'Ajustes' }} title="Inteligência artificial">
      <List
        header="O que a IA faz"
        footer="A IA usa o modelo Claude, da Anthropic. Os dados enviados são apenas os necessários para cada tarefa."
      >
        <Row
          icon={<span className="text-[26px]">📷</span>}
          title="Foto de nota ou recibo"
          subtitle="Fotografe e o lançamento é preenchido sozinho"
        />
        <Row
          icon={<span className="text-[26px]">💬</span>}
          title="Chat e voz"
          subtitle="Escreva ou fale: “mercado 230 ontem no crédito”"
        />
        <Row
          icon={<span className="text-[26px]">🏦</span>}
          title="Categorização de extrato"
          subtitle="Importe o extrato e cada linha ganha categoria"
        />
        <Row
          icon={<span className="text-[26px]">✨</span>}
          title="Insights do mês"
          subtitle="Observações inteligentes em Relatórios"
        />
      </List>

      <section>
        <SectionTitle>Como ativar</SectionTitle>
        <div className="rounded-ios bg-card p-4 shadow-card">
          <Steps
            steps={[
              <>
                Crie uma chave de API em <Code>console.anthropic.com</Code>.
              </>,
              <>
                Defina <Code>ANTHROPIC_API_KEY</Code> no arquivo <Code>.env.local</Code>{' '}
                — ou nas variáveis do projeto na Vercel.
              </>,
              <>Reinicie o servidor (ou republique na Vercel).</>,
            ]}
          />
        </div>
      </section>

      <div className="space-y-3">
        <Button variant="tinted" onClick={() => void test()} loading={testing}>
          Testar conexão
        </Button>

        {result?.kind === 'ok' && (
          <div className="rounded-ios bg-green-soft p-4">
            <p className="text-[15px] font-semibold text-green">IA funcionando!</p>
            <p className="mt-1 text-[13px] leading-snug text-label2">
              A chave está configurada e o modelo entendeu “café 12 reais hoje”.
              Pode usar foto, chat, voz e importação.
            </p>
          </div>
        )}

        {result?.kind === 'no_key' && (
          <div
            className="rounded-ios p-4"
            style={{ background: 'color-mix(in srgb, var(--orange) 12%, transparent)' }}
          >
            <p className="text-[15px] font-semibold text-orange">Chave não configurada</p>
            <p className="mt-1 text-[13px] leading-snug text-label2">
              Defina <Code>ANTHROPIC_API_KEY</Code> seguindo os passos acima e teste
              novamente.
            </p>
          </div>
        )}

        {result?.kind === 'error' && (
          <div className="rounded-ios bg-red-soft p-4">
            <p className="text-[15px] font-semibold text-red">Erro no teste</p>
            <p className="mt-1 break-words text-[13px] leading-snug text-label2">
              {result.message}
            </p>
          </div>
        )}
      </div>
    </Screen>
  );
}
