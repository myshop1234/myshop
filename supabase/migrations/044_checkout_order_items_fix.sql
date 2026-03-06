-- Fix checkout: order_items not inserted because RLS on products hides rows from buyer.
-- Minimal patch: add RLS policy so join returns rows; replace only inner order_items loop
-- with INSERT...SELECT. Rest of create_parent_order_from_cart unchanged (source: 013).

-- 1) Allow buyers to read product when it is in their active cart (so checkout can read price).
create policy "products_select_in_buyer_active_cart"
  on public.products for select
  using (
    exists (
      select 1 from public.cart_items ci
      join public.carts c on c.id = ci.cart_id
      where ci.product_id = products.id
        and c.buyer_id = auth.uid()
        and c.status = 'active'
    )
  );

-- 2) Patch: only the order_items insertion. All other logic/validations unchanged.
create or replace function public.create_parent_order_from_cart()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_cart_id uuid;
  v_parent_id uuid;
  v_total numeric := 0;
  v_store_id uuid;
  v_store_total numeric;
  v_order_id uuid;
  v_item record;
begin
  if v_buyer_id is null then
    raise exception 'Unauthorized';
  end if;

  select c.id into v_cart_id
  from carts c
  where c.buyer_id = v_buyer_id and c.status = 'active'
  limit 1;

  if v_cart_id is null then
    raise exception 'No active cart found';
  end if;

  if not exists (select 1 from cart_items where cart_id = v_cart_id limit 1) then
    raise exception 'Cart is empty';
  end if;

  -- Create parent order (total computed below)
  insert into parent_orders (buyer_id, status, total_amount, currency)
  values (v_buyer_id, 'pending', 0, 'USD')
  returning id into v_parent_id;

  -- Group cart items by store and create one order per store
  for v_store_id in
    select distinct p.store_id
    from cart_items ci
    join products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id
  loop
    v_store_total := 0;

    -- Store subtotal
    select coalesce(sum(p.price * ci.quantity), 0) into v_store_total
    from cart_items ci
    join products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id and p.store_id = v_store_id;

    -- Create child order for this store
    insert into orders (buyer_id, store_id, total_amount, currency, status, parent_order_id)
    values (v_buyer_id, v_store_id, v_store_total, 'USD', 'pending', v_parent_id)
    returning id into v_order_id;

    -- Order items for this store (patch: INSERT...SELECT so rows are inserted when RLS allows)
    insert into order_items (order_id, product_id, quantity, unit_price)
    select v_order_id, ci.product_id, ci.quantity, p.price
    from cart_items ci
    join products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id and p.store_id = v_store_id;

    v_total := v_total + v_store_total;
  end loop;

  -- Update parent total
  update parent_orders set total_amount = v_total where id = v_parent_id;

  -- Mark cart as converted
  update carts set status = 'converted' where id = v_cart_id;

  return v_parent_id;
end;
$$;
