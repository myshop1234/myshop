-- Order state machine: status + payment_status with CHECKs and guardrails.

-- 1) Add payment_status to orders if not present
alter table public.orders
  add column if not exists payment_status text not null default 'unpaid';

-- Ensure any existing rows have payment_status set before we add the check
update public.orders
  set payment_status = coalesce(nullif(trim(payment_status), ''), 'unpaid')
  where payment_status is null or trim(payment_status) = '';

alter table public.orders
  alter column payment_status set default 'unpaid';

-- 2) Replace status constraint so we can use 'processing'
alter table public.orders
  drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (status in ('pending', 'processing', 'completed', 'cancelled'));

-- Migrate existing: 'paid' status -> payment_status = 'paid', status = 'processing'
update public.orders
  set payment_status = 'paid', status = 'processing'
  where status = 'paid';

-- payment_status constraint
alter table public.orders
  drop constraint if exists orders_payment_status_check;

alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in ('unpaid', 'paid', 'refunded'));

-- 3) Valid combinations
-- If payment_status = 'paid' then status cannot be 'cancelled'
alter table public.orders
  add constraint orders_paid_not_cancelled
  check (payment_status <> 'paid' or status <> 'cancelled');

-- If status = 'completed' then payment_status must be 'paid'
alter table public.orders
  add constraint orders_completed_implies_paid
  check (status <> 'completed' or payment_status = 'paid');

-- If payment_status = 'unpaid' then status cannot be 'completed'
alter table public.orders
  add constraint orders_unpaid_not_completed
  check (payment_status <> 'unpaid' or status <> 'completed');

-- 4) Trigger: prevent changing payment_status from 'paid' back to 'unpaid'
create or replace function public.orders_prevent_paid_to_unpaid()
returns trigger
language plpgsql
as $$
begin
  if old.payment_status = 'paid' and new.payment_status = 'unpaid' then
    raise exception 'Cannot change payment_status from paid back to unpaid';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_prevent_paid_to_unpaid_trigger on public.orders;

create trigger orders_prevent_paid_to_unpaid_trigger
  before update on public.orders
  for each row
  when (old.payment_status is distinct from new.payment_status)
  execute function public.orders_prevent_paid_to_unpaid();

-- 5) Index for dashboards
create index if not exists idx_orders_payment_status_created_at
  on public.orders (payment_status, created_at desc);

-- 6) Pay simulation: set orders to processing + paid (align with new state machine)
create or replace function public.pay_parent_order_simulation(p_parent_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer_id uuid := auth.uid();
begin
  if v_buyer_id is null then
    raise exception 'Unauthorized';
  end if;

  if not exists (
    select 1 from parent_orders
    where id = p_parent_id and buyer_id = v_buyer_id
  ) then
    raise exception 'Not found';
  end if;

  update parent_orders
  set status = 'paid'
  where id = p_parent_id and buyer_id = v_buyer_id;

  update orders
  set status = 'processing', payment_status = 'paid'
  where parent_order_id = p_parent_id;
end;
$$;
