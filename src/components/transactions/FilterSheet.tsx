'use client';

import React from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { Button, SegmentedControl } from '@/components/ui/Controls';
import { CategoryBadge, MemberDot } from '@/components/ui/Bits';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@/lib/defaults';
import type { Card, Category, Member, PaymentMethod } from '@/lib/types';
import {
  countActiveFilters,
  EMPTY_FILTERS,
  type TxFilters,
  type TypeFilter,
} from './filters';

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`press flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] font-medium ${
        selected ? 'bg-tint text-white' : 'bg-fill text-label'
      }`}
    >
      {children}
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="pb-1.5 text-[13px] font-medium uppercase tracking-wide text-label2">
        {title}
      </h3>
      {children}
    </section>
  );
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/** Sheet de filtros da tela de Lançamentos */
export function FilterSheet({
  open,
  onClose,
  filters,
  onChange,
  categories,
  cards,
  members,
}: {
  open: boolean;
  onClose: () => void;
  filters: TxFilters;
  onChange: (f: TxFilters) => void;
  categories: Category[];
  cards: Card[];
  members: Member[];
}) {
  const visibleCategories =
    filters.type === 'all'
      ? categories
      : categories.filter((c) => c.type === filters.type);

  const setType = (t: TypeFilter) => {
    onChange({
      ...filters,
      type: t,
      // remove categorias selecionadas que não pertencem ao novo tipo
      categoryIds:
        t === 'all'
          ? filters.categoryIds
          : filters.categoryIds.filter(
              (id) => categories.find((c) => c.id === id)?.type === t
            ),
    });
  };

  return (
    <Sheet open={open} onClose={onClose} title="Filtrar">
      <div className="space-y-5 pt-2">
        <Section title="Tipo">
          <SegmentedControl<TypeFilter>
            options={[
              { value: 'all', label: 'Todos' },
              { value: 'expense', label: 'Despesas' },
              { value: 'income', label: 'Receitas' },
            ]}
            value={filters.type}
            onChange={setType}
          />
        </Section>

        <Section title="Categoria">
          <div className="flex flex-wrap gap-2">
            {visibleCategories.map((c) => (
              <Chip
                key={c.id}
                selected={filters.categoryIds.includes(c.id)}
                onClick={() =>
                  onChange({ ...filters, categoryIds: toggle(filters.categoryIds, c.id) })
                }
              >
                <CategoryBadge category={c} size={20} />
                {c.name}
              </Chip>
            ))}
          </div>
        </Section>

        {members.length > 1 && (
          <Section title="Membro">
            <div className="flex flex-wrap gap-2">
              {members.map((m) => (
                <Chip
                  key={m.id}
                  selected={filters.memberIds.includes(m.id)}
                  onClick={() =>
                    onChange({ ...filters, memberIds: toggle(filters.memberIds, m.id) })
                  }
                >
                  <MemberDot member={m} size={18} />
                  {m.name}
                </Chip>
              ))}
            </div>
          </Section>
        )}

        {cards.length > 0 && (
          <Section title="Cartão">
            <div className="flex flex-wrap gap-2">
              {cards.map((c) => (
                <Chip
                  key={c.id}
                  selected={filters.cardIds.includes(c.id)}
                  onClick={() =>
                    onChange({ ...filters, cardIds: toggle(filters.cardIds, c.id) })
                  }
                >
                  <span
                    aria-hidden
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: c.color }}
                  />
                  {c.name}
                </Chip>
              ))}
            </div>
          </Section>
        )}

        <Section title="Método de pagamento">
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m: PaymentMethod) => (
              <Chip
                key={m}
                selected={filters.methods.includes(m)}
                onClick={() => onChange({ ...filters, methods: toggle(filters.methods, m) })}
              >
                {PAYMENT_METHOD_LABELS[m]}
              </Chip>
            ))}
          </div>
        </Section>

        <Button
          variant="gray"
          disabled={countActiveFilters(filters) === 0}
          onClick={() => onChange(EMPTY_FILTERS)}
        >
          Limpar filtros
        </Button>
      </div>
    </Sheet>
  );
}
