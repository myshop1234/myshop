-- Atomic cart add: upsert cart_items by (cart_id, product_id) and return new quantity.
-- RPC is security definer; enforces that cart belongs to auth.uid().
create or replace function public.cart_add_item(p_cart_id uuid, p_product_id uuid, p_delta int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_qty int;
begin
  if not exists (
    select 1 from public.carts
    where id = p_cart_id and buyer_id = auth.uid()
  ) then
    raise exception 'Unauthorized: cart not found or access denied';
  end if;

  insert into public.cart_items (cart_id, product_id, quantity)
  values (p_cart_id, p_product_id, p_delta)
  on conflict (cart_id, product_id)
  do update set quantity = public.cart_items.quantity + excluded.quantity
  returning quantity into v_qty;

  return v_qty;
end;
$$;
