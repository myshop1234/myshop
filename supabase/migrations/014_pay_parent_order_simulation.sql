-- Pay simulation: mark parent order and its sub-orders as paid.
-- Called by POST /api/pay/parent with JWT (buyer must own the parent order).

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
  set status = 'paid'
  where parent_order_id = p_parent_id;
end;
$$;
