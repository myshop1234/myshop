-- Atomic cart set: set exact quantity (or delete if <= 0), cap to stock, return final qty.
-- RPC is security definer; enforces that cart belongs to auth.uid().
create or replace function public.cart_set_item(p_cart_id uuid, p_product_id uuid, p_qty int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stock int;
  v_unlimited boolean;
  v_qty int;
begin
  if not exists (
    select 1 from public.carts
    where id = p_cart_id and buyer_id = auth.uid()
  ) then
    raise exception 'Unauthorized: cart not found or access denied';
  end if;

  if p_qty <= 0 then
    delete from public.cart_items
    where cart_id = p_cart_id and product_id = p_product_id;
    return 0;
  end if;

  select coalesce(p.stock, 0), coalesce(p.is_unlimited, true)
  into v_stock, v_unlimited
  from public.products p
  where p.id = p_product_id;

  if not found then
    raise exception 'Product not found';
  end if;

  if not v_unlimited and (v_stock is null or v_stock <= 0) then
    delete from public.cart_items
    where cart_id = p_cart_id and product_id = p_product_id;
    raise exception 'Out of stock';
  end if;

  v_qty := p_qty;
  if not v_unlimited then
    v_qty := least(p_qty, v_stock);
  end if;

  insert into public.cart_items (cart_id, product_id, quantity)
  values (p_cart_id, p_product_id, v_qty)
  on conflict (cart_id, product_id)
  do update set quantity = excluded.quantity
  returning quantity into v_qty;

  return v_qty;
end;
$$;
