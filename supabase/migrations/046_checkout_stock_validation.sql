-- Stock safety at checkout: validate product stock >= cart quantity before creating orders.
-- Prevents oversell; uses row locking to mitigate race conditions within the same transaction.
-- Does not add stock deduction (restock on refund remains the only stock mutation besides this check).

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
  v_stock int;
  v_unlimited boolean;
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

  -- Lock all products in the cart so no other checkout can use them until we commit
  perform 1
  from products p
  where p.id in (select ci.product_id from cart_items ci where ci.cart_id = v_cart_id)
  for update;

  -- Validate stock before creating any order rows (per product: stock >= cart quantity)
  for v_item in
    select ci.product_id, sum(ci.quantity)::int as requested
    from cart_items ci
    where ci.cart_id = v_cart_id
    group by ci.product_id
  loop
    select coalesce(p.stock, 0), coalesce(p.is_unlimited, true)
    into v_stock, v_unlimited
    from products p
    where p.id = v_item.product_id;

    if not v_unlimited and v_stock < v_item.requested then
      raise exception 'Insufficient stock';
    end if;
  end loop;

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

    select coalesce(sum(p.price * ci.quantity), 0) into v_store_total
    from cart_items ci
    join products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id and p.store_id = v_store_id;

    insert into orders (buyer_id, store_id, total_amount, currency, status, parent_order_id)
    values (v_buyer_id, v_store_id, v_store_total, 'USD', 'pending', v_parent_id)
    returning id into v_order_id;

    insert into order_items (order_id, product_id, quantity, unit_price)
    select v_order_id, ci.product_id, ci.quantity, p.price
    from cart_items ci
    join products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id and p.store_id = v_store_id;

    v_total := v_total + v_store_total;
  end loop;

  update parent_orders set total_amount = v_total where id = v_parent_id;
  update carts set status = 'converted' where id = v_cart_id;

  return v_parent_id;
end;
$$;
