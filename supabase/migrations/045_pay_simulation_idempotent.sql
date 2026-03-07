-- Order/payment hardening: make pay_parent_order_simulation idempotent.
-- If parent is already paid, return without error and without re-running updates.
-- Prevents duplicate downstream effects if RPC is called twice (e.g. retries).

create or replace function public.pay_parent_order_simulation(p_parent_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_current_status text;
begin
  if v_buyer_id is null then
    raise exception 'Unauthorized';
  end if;

  select status into v_current_status
  from parent_orders
  where id = p_parent_id and buyer_id = v_buyer_id;

  if not found then
    raise exception 'Not found';
  end if;

  if v_current_status = 'paid' then
    return; -- already paid: idempotent no-op
  end if;

  update parent_orders
  set status = 'paid'
  where id = p_parent_id and buyer_id = v_buyer_id;

  update orders
  set status = 'processing', payment_status = 'paid'
  where parent_order_id = p_parent_id;
end;
$$;
