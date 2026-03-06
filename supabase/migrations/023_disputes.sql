-- Disputes MVP: buyer creates, admin manages.

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_disputes_buyer_created on public.disputes (buyer_id, created_at desc);
create index idx_disputes_status_created on public.disputes (status, created_at desc);
create index idx_disputes_order_id on public.disputes (order_id);

create or replace function public.disputes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger disputes_updated_at_trigger
  before update on public.disputes
  for each row
  execute function public.disputes_updated_at();

alter table public.disputes enable row level security;

-- Buyer: insert only for own order (order must belong to buyer)
create policy "disputes_insert_buyer_own_order"
  on public.disputes for insert
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_id and o.buyer_id = auth.uid()
    )
  );

-- Buyer: select own disputes
create policy "disputes_select_buyer"
  on public.disputes for select
  using (buyer_id = auth.uid());

-- Admin: select all
create policy "disputes_select_admin"
  on public.disputes for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Admin: update all (status etc.)
create policy "disputes_update_admin"
  on public.disputes for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );
