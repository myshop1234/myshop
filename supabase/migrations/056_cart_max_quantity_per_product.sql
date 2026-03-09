-- قواعد الشراء: أقصى 5 قطع لكل منتج في السلة

create or replace function public.cart_add_item(p_cart_id uuid, p_product_id uuid, p_delta int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_qty int;
  v_max int := 5;
begin
  if not exists (
    select 1 from public.carts
    where id = p_cart_id and buyer_id = auth.uid()
  ) then
    raise exception 'Unauthorized: cart not found or access denied';
  end if;

  insert into public.cart_items (cart_id, product_id, quantity)
  values (p_cart_id, p_product_id, least(p_delta, v_max))
  on conflict (cart_id, product_id)
  do update set quantity = least(public.cart_items.quantity + excluded.quantity, v_max)
  returning quantity into v_qty;

  return v_qty;
end;
$$;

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
  v_max int := 5;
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

  v_qty := least(p_qty, v_max);
  if not v_unlimited then
    v_qty := least(v_qty, v_stock);
  end if;

  insert into public.cart_items (cart_id, product_id, quantity)
  values (p_cart_id, p_product_id, v_qty)
  on conflict (cart_id, product_id)
  do update set quantity = excluded.quantity
  returning quantity into v_qty;

  return v_qty;
end;
$$;
