-- Parent orders + checkout RPC for cart → orders flow.
-- Checkout API and /api/orders, /api/pay/parent depend on this.

-- 1) Parent orders (one per checkout = basket)
create table public.parent_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  total_amount numeric not null,
  currency text not null default 'USD',
  created_at timestamptz not null default now()
);

create index idx_parent_orders_buyer_id on public.parent_orders (buyer_id);

alter table public.parent_orders enable row level security;

create policy "parent_orders_select_own"
  on public.parent_orders for select
  using (buyer_id = auth.uid());

create policy "parent_orders_insert_own"
  on public.parent_orders for insert
  with check (buyer_id = auth.uid());

create policy "parent_orders_update_own"
  on public.parent_orders for update
  using (buyer_id = auth.uid())
  with check (buyer_id = auth.uid());

-- 2) Link orders to parent (one order per store per checkout)
alter table public.orders
  add column if not exists parent_order_id uuid references public.parent_orders(id) on delete set null;

create index if not exists idx_orders_parent_order_id on public.orders (parent_order_id);

-- 3) RPC: create parent order from current user's active cart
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

    -- Order items for this store
    for v_item in
      select ci.product_id, ci.quantity, p.price as unit_price
      from cart_items ci
      join products p on p.id = ci.product_id
      where ci.cart_id = v_cart_id and p.store_id = v_store_id
    loop
      insert into order_items (order_id, product_id, quantity, unit_price)
      values (v_order_id, v_item.product_id, v_item.quantity, v_item.unit_price);
    end loop;

    v_total := v_total + v_store_total;
  end loop;

  -- Update parent total
  update parent_orders set total_amount = v_total where id = v_parent_id;

  -- Mark cart as converted
  update carts set status = 'converted' where id = v_cart_id;

  return v_parent_id;
end;
$$;
