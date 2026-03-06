-- MyShop POS Schema (Supabase)
-- Run in Supabase SQL Editor

-- Operators (PIN-only auth, no Supabase Auth)
create table if not exists public.operators (
  id uuid primary key default gen_random_uuid(),
  pin_hash text not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cards (brand + last4 for lookup)
create table if not exists public.pos_cards (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  last4 text not null,
  customer_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pos_cards_brand_last4 on public.pos_cards (brand, last4);

-- Charge limits per card
create table if not exists public.charge_limits (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.pos_cards(id) on delete cascade,
  daily_limit_iqd bigint not null default 0,
  single_txn_limit_iqd bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_charge_limits_card_id on public.charge_limits (card_id);

-- Ledger (charge records)
create table if not exists public.ledger (
  id uuid primary key default gen_random_uuid(),
  charge_id uuid not null,
  card_id uuid not null references public.pos_cards(id) on delete restrict,
  amount_iqd bigint not null,
  status text not null check (status in ('pending', 'completed', 'failed')),
  operator_id uuid not null references public.operators(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ledger_card_id on public.ledger (card_id);
create index if not exists idx_ledger_created_at on public.ledger (created_at);

-- Overrides (when operator exceeds limits)
create table if not exists public.charge_overrides (
  id uuid primary key default gen_random_uuid(),
  charge_id uuid not null,
  ledger_id uuid not null references public.ledger(id) on delete cascade,
  operator_id uuid not null references public.operators(id) on delete restrict,
  reason text not null,
  approved_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Alerts (limit proximity, override, etc.)
create table if not exists public.charge_alerts (
  id uuid primary key default gen_random_uuid(),
  charge_id uuid not null,
  ledger_id uuid not null references public.ledger(id) on delete cascade,
  alert_type text not null,
  message text not null,
  created_at timestamptz not null default now()
);
