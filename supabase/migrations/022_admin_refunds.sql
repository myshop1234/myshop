-- Admin refunds: table, RLS, and RPC with ledger reversal.

-- 1) Refunds table
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  reason text,
  created_at timestamptz not null default now(),
  unique(order_id)
);

create index idx_refunds_order_id on public.refunds (order_id);
create index idx_refunds_created_by on public.refunds (created_by);

alter table public.refunds enable row level security;

-- 2) RLS: admin can select and insert; others no access
create policy "refunds_select_admin"
  on public.refunds for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

create policy "refunds_insert_admin"
  on public.refunds for insert
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- 3) RPC: admin refund order + ledger reversal
create or replace function public.admin_refund_order(p_order_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_order record;
  v_total numeric;
  v_platform_fee numeric;
  v_merchant_net numeric;
  v_platform_account_id uuid;
  v_merchant_account_id uuid;
  v_txn_id uuid := gen_random_uuid();
begin
  if v_admin_id is null then
    raise exception 'Not authorized';
  end if;

  if not exists (
    select 1 from public.profiles where id = v_admin_id and role = 'admin'
  ) then
    raise exception 'Not authorized';
  end if;

  select id, total_amount, currency, store_id, payment_status
  into v_order
  from public.orders
  where id = p_order_id;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_order.payment_status <> 'paid' then
    raise exception 'Order is not paid';
  end if;

  if exists (select 1 from public.refunds where order_id = p_order_id) then
    raise exception 'Already refunded';
  end if;

  insert into public.refunds (order_id, created_by, reason)
  values (p_order_id, v_admin_id, p_reason);

  update public.orders
  set payment_status = 'refunded'
  where id = p_order_id;

  v_total := v_order.total_amount;
  v_platform_fee := round(v_total * 0.01, 2);
  v_merchant_net := v_total - v_platform_fee;

  select id into v_platform_account_id
  from public.ledger_accounts
  where account_type = 'platform'
  limit 1;

  select la.id into v_merchant_account_id
  from public.ledger_accounts la
  join public.stores s on s.owner_id = la.owner_id
  where s.id = v_order.store_id and la.account_type = 'merchant'
  limit 1;

  if v_platform_account_id is not null and v_platform_fee > 0 then
    insert into public.ledger_entry_lines (
      transaction_id, order_id, account_id, direction, amount, currency, release_at
    )
    values (
      v_txn_id, p_order_id, v_platform_account_id, 'debit', v_platform_fee,
      coalesce(v_order.currency, 'USD'), now()
    );
  end if;

  if v_merchant_account_id is not null and v_merchant_net > 0 then
    insert into public.ledger_entry_lines (
      transaction_id, order_id, account_id, direction, amount, currency, release_at
    )
    values (
      v_txn_id, p_order_id, v_merchant_account_id, 'debit', v_merchant_net,
      coalesce(v_order.currency, 'USD'), now()
    );
  end if;
end;
$$;
