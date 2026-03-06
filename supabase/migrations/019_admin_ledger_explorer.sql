-- Admin Ledger Explorer: optional entry lines table + RPC to join with ledger_accounts.
-- If ledger_accounts exists but no entry table, create one for marketplace entries.

create table if not exists public.ledger_entry_lines (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid,
  order_id uuid references public.orders(id) on delete set null,
  account_id uuid not null references public.ledger_accounts(id) on delete restrict,
  direction text not null check (direction in ('credit', 'debit')),
  amount numeric not null,
  currency text not null default 'USD',
  created_at timestamptz not null default now(),
  release_at timestamptz
);

create index if not exists idx_ledger_entry_lines_account_id on public.ledger_entry_lines (account_id);
create index if not exists idx_ledger_entry_lines_created_at on public.ledger_entry_lines (created_at desc);

-- RPC: admin ledger explorer with optional filters (security definer so admin can read via API).
create or replace function public.get_admin_ledger_explorer(
  p_account_type text default null,
  p_direction text default null,
  p_from timestamptz default null,
  p_to timestamptz default null,
  p_owner_id uuid default null
)
returns table (
  id uuid,
  transaction_id uuid,
  order_id uuid,
  account_id uuid,
  owner_id uuid,
  account_type text,
  direction text,
  amount numeric,
  currency text,
  created_at timestamptz,
  release_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select
    le.id,
    le.transaction_id,
    le.order_id,
    le.account_id,
    la.owner_id,
    la.account_type,
    le.direction,
    le.amount,
    le.currency,
    le.created_at,
    le.release_at
  from public.ledger_entry_lines le
  join public.ledger_accounts la on la.id = le.account_id
  where
    (p_account_type is null or la.account_type = p_account_type)
    and (p_direction is null or le.direction = p_direction)
    and (p_from is null or le.created_at >= p_from)
    and (p_to is null or le.created_at <= p_to)
    and (p_owner_id is null or la.owner_id = p_owner_id)
  order by le.created_at desc
  limit 100;
$$;
