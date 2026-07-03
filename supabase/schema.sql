-- ============================================================
-- Gastos — esquema Supabase (cole no SQL Editor e execute)
-- Valores monetários em CENTAVOS (bigint). Datas 'YYYY-MM-DD'.
-- ============================================================

-- ===== Tabelas =====

-- Gera código de convite de 10 caracteres num alfabeto sem ambiguidade
-- (A-Z sem I/O + 2-9): ~48 bits de entropia — inviável de forçar por tentativa.
create or replace function public.generate_invite_code(p_len int default 10)
returns text
language plpgsql
volatile
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text := '';
  i int;
begin
  for i in 1..p_len loop
    v_code := v_code || substr(v_alphabet, 1 + floor(random() * 32)::int, 1);
  end loop;
  return v_code;
end;
$$;

-- Casa (grupo familiar).
create table if not exists public.households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  invite_code text unique not null default public.generate_invite_code(),
  created_at  timestamptz not null default now()
);

-- Perfil do usuário (1:1 com auth.users), sempre vinculado a uma casa.
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null,
  color        text not null,
  created_at   timestamptz not null default now()
);

-- Categorias de gasto/receita da casa.
create table if not exists public.categories (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null,
  icon         text not null,
  color        text not null,
  type         text not null check (type in ('expense', 'income')),
  budget       bigint,                     -- orçamento mensal em centavos; null = sem orçamento
  sort         int not null default 0
);

-- Cartões de crédito da casa.
create table if not exists public.cards (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name         text not null,
  color        text not null,
  closing_day  int not null check (closing_day between 1 and 28),
  due_day      int not null check (due_day between 1 and 28)
);

-- Lançamentos recorrentes (assinaturas, salário etc.).
create table if not exists public.recurrings (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households (id) on delete cascade,
  description    text not null,
  amount         bigint not null,          -- centavos
  type           text not null check (type in ('expense', 'income')),
  category_id    uuid references public.categories (id) on delete set null,
  day            int not null check (day between 1 and 28),
  payment_method text not null,
  card_id        uuid references public.cards (id) on delete set null,
  active         boolean not null default true,
  -- último mês ('YYYY-MM') já processado pela geração automática de lançamentos
  last_generated_month text
);

-- Transações. id é TEXT: o cliente gera os ids,
-- inclusive determinísticos como 'rec-<uuid>-<YYYY-MM>'.
create table if not exists public.transactions (
  id                text primary key,
  household_id      uuid not null references public.households (id) on delete cascade,
  member_id         uuid references public.profiles (id) on delete set null,
  type              text not null check (type in ('expense', 'income')),
  amount            bigint not null,       -- centavos, sempre positivo
  description       text not null,
  merchant          text,
  date              date not null,
  category_id       uuid references public.categories (id) on delete set null,
  card_id           uuid references public.cards (id) on delete set null,
  payment_method    text not null,
  source            text not null,
  installment_group text,
  installment_num   int,
  installment_total int,
  recurring_id      uuid references public.recurrings (id) on delete set null,
  notes             text,
  created_at        timestamptz not null default now()
);

-- ===== Índices =====

create index if not exists idx_transactions_household_date on public.transactions (household_id, date desc);
create index if not exists idx_profiles_household   on public.profiles (household_id);
create index if not exists idx_categories_household on public.categories (household_id);
create index if not exists idx_cards_household      on public.cards (household_id);
create index if not exists idx_recurrings_household on public.recurrings (household_id);

-- ===== Helper de RLS =====

-- Retorna o household_id do profile do usuário autenticado.
-- SECURITY DEFINER evita recursão nas policies de profiles.
create or replace function public.my_household_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select household_id from public.profiles where id = auth.uid();
$$;

revoke all on function public.my_household_id() from public;
grant execute on function public.my_household_id() to authenticated;

-- ===== RLS =====

alter table public.households   enable row level security;
alter table public.profiles     enable row level security;
alter table public.categories   enable row level security;
alter table public.cards        enable row level security;
alter table public.recurrings   enable row level security;
alter table public.transactions enable row level security;

-- households: membro só enxerga a própria casa (escrita apenas via RPC).
drop policy if exists "households_select" on public.households;
create policy "households_select" on public.households
  for select using (id = public.my_household_id());

-- profiles: membros da mesma casa se enxergam (escrita apenas via RPC).
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select using (household_id = public.my_household_id());

-- categories/cards/recurrings/transactions: CRUD completo dentro da casa.
drop policy if exists "categories_all" on public.categories;
create policy "categories_all" on public.categories
  for all
  using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

drop policy if exists "cards_all" on public.cards;
create policy "cards_all" on public.cards
  for all
  using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

drop policy if exists "recurrings_all" on public.recurrings;
create policy "recurrings_all" on public.recurrings
  for all
  using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

drop policy if exists "transactions_all" on public.transactions;
create policy "transactions_all" on public.transactions
  for all
  using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

-- ===== RPCs =====

-- Cria a casa do usuário, o profile e semeia as categorias padrão.
-- Idempotente: se o profile já existe, retorna a casa existente.
create or replace function public.create_household(p_household_name text, p_user_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household uuid;
  -- 8 cores hex estilo iOS para o membro
  v_colors text[] := array['#FF3B30','#FF9500','#FFCC00','#34C759','#30B0C7','#007AFF','#5856D6','#AF52DE'];
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  -- Idempotência: já tem profile? Retorna a casa dele.
  select household_id into v_household from public.profiles where id = auth.uid();
  if v_household is not null then
    return v_household;
  end if;

  -- Insere com retry: colisão de invite_code sorteia outro código
  loop
    begin
      insert into public.households (name, invite_code)
      values (trim(p_household_name), public.generate_invite_code())
      returning id into v_household;
      exit;
    exception when unique_violation then
      -- código colidiu (probabilidade ínfima); tenta novamente
    end;
  end loop;

  insert into public.profiles (id, household_id, name, color)
  values (auth.uid(), v_household, trim(p_user_name), v_colors[1 + floor(random() * 8)::int]);

  -- Semeia as categorias padrão (cópia exata de DEFAULT_CATEGORIES em src/lib/defaults.ts)
  insert into public.categories (household_id, name, icon, color, type, budget, sort) values
    (v_household, 'Alimentação',      '🍽️', '#FF9500', 'expense', null, 0),
    (v_household, 'Mercado',          '🛒', '#34C759', 'expense', null, 1),
    (v_household, 'Transporte',       '🚗', '#007AFF', 'expense', null, 2),
    (v_household, 'Moradia',          '🏠', '#5856D6', 'expense', null, 3),
    (v_household, 'Saúde',            '💊', '#FF2D55', 'expense', null, 4),
    (v_household, 'Educação',         '📚', '#AF52DE', 'expense', null, 5),
    (v_household, 'Lazer',            '🎬', '#FF3B30', 'expense', null, 6),
    (v_household, 'Viagem',           '✈️', '#30B0C7', 'expense', null, 7),
    (v_household, 'Vestuário',        '👕', '#FFCC00', 'expense', null, 8),
    (v_household, 'Assinaturas',      '📺', '#FF9500', 'expense', null, 9),
    (v_household, 'Pets',             '🐾', '#A2845E', 'expense', null, 10),
    (v_household, 'Presentes',        '🎁', '#FF2D55', 'expense', null, 11),
    (v_household, 'Impostos e taxas', '🧾', '#8E8E93', 'expense', null, 12),
    (v_household, 'Outros',           '📦', '#8E8E93', 'expense', null, 13),
    (v_household, 'Salário',          '💼', '#34C759', 'income',  null, 14),
    (v_household, 'Plantões',         '🩺', '#30B0C7', 'income',  null, 15),
    (v_household, 'Investimentos',    '📈', '#007AFF', 'income',  null, 16),
    (v_household, 'Outras receitas',  '➕', '#8E8E93', 'income',  null, 17);

  return v_household;
end;
$$;

-- Entra numa casa existente pelo código de convite.
-- Idempotente: se o profile já existe, retorna a casa dele.
create or replace function public.join_household(p_code text, p_user_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household uuid;
  v_colors text[] := array['#FF3B30','#FF9500','#FFCC00','#34C759','#30B0C7','#007AFF','#5856D6','#AF52DE'];
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  -- Idempotência: já tem profile? Retorna a casa dele.
  select household_id into v_household from public.profiles where id = auth.uid();
  if v_household is not null then
    return v_household;
  end if;

  -- Atraso fixo: torna força bruta de códigos impraticável
  perform pg_sleep(0.3);

  -- Busca por código (sem diferenciar maiúsculas/minúsculas, ignora espaços)
  select id into v_household
  from public.households
  where upper(invite_code) = upper(trim(p_code));

  if v_household is null then
    raise exception 'invalid_code';
  end if;

  insert into public.profiles (id, household_id, name, color)
  values (auth.uid(), v_household, trim(p_user_name), v_colors[1 + floor(random() * 8)::int]);

  return v_household;
end;
$$;

revoke all on function public.create_household(text, text) from public;
revoke all on function public.join_household(text, text) from public;
grant execute on function public.create_household(text, text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;
