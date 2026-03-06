-- Payout requests: merchants request withdrawals from their ledger balance

create table public.payout_requests (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric not null check (amount > 0),
  currency text not null default 'USD',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'paid')),
  created_at timestamptz not null default now()
);

create index idx_payout_requests_merchant_id on public.payout_requests (merchant_id);
create index idx_payout_requests_status on public.payout_requests (status);

alter table public.payout_requests enable row level security;

-- Merchants can insert their own payout requests and read their own
create policy "payout_requests_insert_own"
  on public.payout_requests for insert
  with check (merchant_id = auth.uid());

create policy "payout_requests_select_own"
  on public.payout_requests for select
  using (merchant_id = auth.uid());
