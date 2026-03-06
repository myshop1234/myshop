-- MyShop POS Credit Logic Schema (IQD)
-- Run in Supabase SQL Editor after schema.sql

-- Customers with credit limits (balance is 0 or negative)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('STANDARD', 'TRUSTED')),
  status text not null check (status in ('ACTIVE', 'FROZEN')),
  hard_limit_iqd bigint not null default 0,
  current_balance_iqd bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_status on public.customers (status);

-- Cards linked to customers
create table if not exists public.customer_cards (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  brand text not null check (brand in ('VISA', 'MASTERCARD')),
  last4 text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_cards_brand_last4 on public.customer_cards (brand, last4) where is_active = true;
create index if not exists idx_customer_cards_customer on public.customer_cards (customer_id);

-- VIP overrides (extra_limit_iqd is negative = more credit)
create table if not exists public.overrides (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  extra_limit_iqd bigint not null,
  ends_at timestamptz not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_overrides_customer_active on public.overrides (customer_id) where is_active = true;

-- Ledger entries (charges against customer)
create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  amount_iqd bigint not null,
  status text not null check (status in ('PENDING', 'COMPLETED', 'FAILED')),
  created_at timestamptz not null default now()
);

create index if not exists idx_ledger_entries_customer on public.ledger_entries (customer_id);

-- Usage alerts
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  level text not null,
  usage_percent numeric not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_alerts_customer on public.alerts (customer_id);
