'use client';

import React, { useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { List, Row } from '@/components/ui/List';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Controls';
import { FieldRow, SelectInput, TextInput } from '@/components/ui/Fields';
import {
  ColorDots,
  DeleteConfirm,
  IconSquare,
  SectionTitle,
} from '@/components/settings/SettingsBits';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { uid } from '@/lib/format';
import { PALETTE } from '@/lib/defaults';
import type { Card } from '@/lib/types';

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

export default function CartoesPage() {
  const { cards } = useData();
  const [editing, setEditing] = useState<Card | 'new' | null>(null);

  return (
    <Screen back={{ href: '/ajustes', label: 'Ajustes' }} title="Cartões">
      <div className="space-y-3">
        <List footer="Compras no crédito entram na fatura conforme o dia de fechamento.">
          {cards.length === 0 ? (
            <div className="px-4 py-4 text-[14px] text-label2">
              Nenhum cartão cadastrado.
            </div>
          ) : (
            cards.map((c) => (
              <Row
                key={c.id}
                icon={<IconSquare name="card" color={c.color} />}
                title={c.name}
                subtitle={`fecha dia ${c.closingDay} · vence dia ${c.dueDay}`}
                chevron
                onClick={() => setEditing(c)}
              />
            ))
          )}
        </List>
        <Button variant="tinted" onClick={() => setEditing('new')}>
          Novo cartão
        </Button>
      </div>

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Novo cartão' : 'Editar cartão'}
      >
        {editing !== null && (
          <CardForm
            key={editing === 'new' ? 'new' : editing.id}
            card={editing === 'new' ? null : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Sheet>
    </Screen>
  );
}

function CardForm({ card, onDone }: { card: Card | null; onDone: () => void }) {
  const { saveCard, removeCard } = useData();
  const { toast } = useUI();

  const [name, setName] = useState(card?.name ?? '');
  const [color, setColor] = useState(card?.color ?? PALETTE[5]);
  const [closingDay, setClosingDay] = useState(card?.closingDay ?? 5);
  const [dueDay, setDueDay] = useState(card?.dueDay ?? 12);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await saveCard({
        id: card?.id ?? uid(),
        name: name.trim(),
        color,
        closingDay,
        dueDay,
      });
      toast(card ? 'Cartão atualizado' : 'Cartão criado');
      onDone();
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!card) return;
    await removeCard(card.id);
    toast('Cartão excluído');
    onDone();
  }

  return (
    <div className="space-y-6 pt-2">
      <List>
        <FieldRow label="Nome">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Nubank"
            autoFocus={!card}
          />
        </FieldRow>
        <FieldRow label="Dia de fechamento">
          <SelectInput value={String(closingDay)} onChange={(v) => setClosingDay(Number(v))}>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                Dia {d}
              </option>
            ))}
          </SelectInput>
        </FieldRow>
        <FieldRow label="Dia de vencimento">
          <SelectInput value={String(dueDay)} onChange={(v) => setDueDay(Number(v))}>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                Dia {d}
              </option>
            ))}
          </SelectInput>
        </FieldRow>
      </List>

      <section>
        <SectionTitle>Cor</SectionTitle>
        <div className="rounded-ios bg-card p-4 shadow-card">
          <ColorDots value={color} onChange={setColor} />
        </div>
      </section>

      <div className="space-y-3">
        <Button onClick={save} disabled={!name.trim()} loading={saving}>
          Salvar
        </Button>
        {card && (
          <DeleteConfirm
            label="Excluir cartão"
            message="Excluir este cartão? Os lançamentos serão mantidos, sem cartão."
            onConfirm={() => void remove()}
          />
        )}
      </div>
    </div>
  );
}
