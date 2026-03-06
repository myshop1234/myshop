-- Restock physical products when an order is refunded (payment_status: paid -> refunded).
-- Idempotent: runs only when old.payment_status = 'paid' and new.payment_status = 'refunded'.

create or replace function public.orders_restock_on_refund()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  if old.payment_status is distinct from 'paid' or new.payment_status is distinct from 'refunded' then
    return new;
  end if;

  for r in
    select oi.product_id, oi.quantity, p.product_type, p.is_unlimited
    from public.order_items oi
    join public.products p on p.id = oi.product_id
    where oi.order_id = new.id
  loop
    if r.product_type = 'physical' and r.is_unlimited = false then
      update public.products
      set stock = coalesce(stock, 0) + r.quantity
      where id = r.product_id;
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists orders_restock_on_refund_trigger on public.orders;
create trigger orders_restock_on_refund_trigger
  after update of payment_status on public.orders
  for each row
  execute function public.orders_restock_on_refund();
