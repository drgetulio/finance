'use client';

import React, { useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { List, Row } from '@/components/ui/List';
import { Sheet } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Controls';
import { FieldRow, TextInput } from '@/components/ui/Fields';
import { CategoryBadge } from '@/components/ui/Bits';
import {
  ColorDots,
  DeleteConfirm,
  EmojiGrid,
  SectionTitle,
} from '@/components/settings/SettingsBits';
import { useData } from '@/lib/state/data';
import { useUI } from '@/lib/state/ui';
import { formatCentsShort, parseAmount, uid } from '@/lib/format';
import { PALETTE } from '@/lib/defaults';
import type { Category, TxType } from '@/lib/types';

interface Editing {
  cat: Category | null;
  type: TxType;
}

export default function CategoriasPage() {
  const { categories } = useData();
  const [editing, setEditing] = useState<Editing | null>(null);

  const expenses = categories.filter((c) => c.type === 'expense');
  const incomes = categories.filter((c) => c.type === 'income');

  const section = (title: string, type: TxType, list: Category[]) => (
    <div className="space-y-3">
      <List header={title}>
        {list.length === 0 ? (
          <div className="px-4 py-4 text-[14px] text-label2">Nenhuma categoria.</div>
        ) : (
          list.map((c) => (
            <Row
              key={c.id}
              icon={<CategoryBadge category={c} size={34} />}
              title={c.name}
              value={c.budget ? `${formatCentsShort(c.budget)}/mês` : '—'}
              chevron
              onClick={() => setEditing({ cat: c, type })}
            />
          ))
        )}
      </List>
      <Button variant="tinted" onClick={() => setEditing({ cat: null, type })}>
        Nova categoria
      </Button>
    </div>
  );

  return (
    <Screen back={{ href: '/ajustes', label: 'Ajustes' }} title="Categorias">
      {section('Despesas', 'expense', expenses)}
      {section('Receitas', 'income', incomes)}

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.cat ? 'Editar categoria' : 'Nova categoria'}
      >
        {editing && (
          <CategoryForm
            key={editing.cat?.id ?? `new-${editing.type}`}
            editing={editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Sheet>
    </Screen>
  );
}

function CategoryForm({ editing, onDone }: { editing: Editing; onDone: () => void }) {
  const { categories, saveCategory, removeCategory } = useData();
  const { toast } = useUI();
  const { cat, type } = editing;

  const [name, setName] = useState(cat?.name ?? '');
  const [icon, setIcon] = useState(cat?.icon ?? '📦');
  const [color, setColor] = useState(cat?.color ?? PALETTE[5]);
  const [budgetText, setBudgetText] = useState(
    cat?.budget != null ? (cat.budget / 100).toFixed(2).replace('.', ',') : ''
  );
  const [saving, setSaving] = useState(false);

  const budgetCents = parseAmount(budgetText);

  async function save() {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await saveCategory({
        id: cat?.id ?? uid(),
        name: name.trim(),
        icon,
        color,
        type,
        budget: type === 'expense' && budgetText.trim() && budgetCents > 0 ? budgetCents : null,
        sort: cat?.sort ?? categories.reduce((m, c) => Math.max(m, c.sort), -1) + 1,
      });
      toast(cat ? 'Categoria atualizada' : 'Categoria criada');
      onDone();
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!cat) return;
    await removeCategory(cat.id);
    toast('Categoria excluída');
    onDone();
  }

  return (
    <div className="space-y-6 pt-2">
      <List>
        <FieldRow label="Nome">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Farmácia"
            autoFocus={!cat}
          />
        </FieldRow>
        {type === 'expense' && (
          <FieldRow label="Orçamento mensal">
            <TextInput
              inputMode="decimal"
              value={budgetText}
              onChange={(e) => setBudgetText(e.target.value)}
              placeholder="Sem orçamento"
            />
          </FieldRow>
        )}
      </List>
      {type === 'expense' && budgetText.trim() !== '' && budgetCents > 0 && (
        <p className="-mt-4 px-4 pt-1.5 text-[13px] text-label2">
          Orçamento: {formatCentsShort(budgetCents)} por mês
        </p>
      )}

      <section>
        <SectionTitle>Ícone</SectionTitle>
        <div className="rounded-ios bg-card p-3 shadow-card">
          <EmojiGrid value={icon} onChange={setIcon} />
        </div>
      </section>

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
        {cat && (
          <DeleteConfirm
            label="Excluir categoria"
            message='Excluir esta categoria? Os lançamentos dela ficarão "Sem categoria".'
            onConfirm={() => void remove()}
          />
        )}
      </div>
    </div>
  );
}
