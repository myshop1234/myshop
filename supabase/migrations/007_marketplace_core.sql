-- Marketplace Core Schema
-- Roles, profiles, stores, products, orders, order_items. RLS only. No payment/ledger.

-- 1) Roles system
create type public.user_role as enum ('user', 'merchant', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now()
);

-- 2) Merchant stores
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  unique(slug)
);

create index idx_stores_owner_id on public.stores (owner_id);

-- 3) Products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  description text,
  price numeric not null,
  currency text not null default 'USD',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_products_store_id on public.products (store_id);

-- 4) Orders (basic structure only)
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete restrict,
  total_amount numeric not null,
  currency text not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled', 'completed')),
  created_at timestamptz not null default now()
);

create index idx_orders_buyer_id on public.orders (buyer_id);
create index idx_orders_store_id on public.orders (store_id);

-- 5) Order items
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price numeric not null
);

create index idx_order_items_order_id on public.order_items (order_id);

-- 6) RLS
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Profiles: users can read and update their own profile
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Stores: public can read approved stores; owners can manage their own store
create policy "stores_select_approved"
  on public.stores for select
  using (status = 'approved');

create policy "stores_all_own"
  on public.stores for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Products: public can read active products; store owners can manage their store's products
create policy "products_select_active"
  on public.products for select
  using (is_active = true);

create policy "products_all_store_owner"
  on public.products for all
  using (
    exists (
      select 1 from public.stores s
      where s.id = products.store_id and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.stores s
      where s.id = products.store_id and s.owner_id = auth.uid()
    )
  );

-- Orders: users can read and create their own orders (as buyer)
create policy "orders_select_own"
  on public.orders for select
  using (buyer_id = auth.uid());

create policy "orders_insert_own"
  on public.orders for insert
  with check (buyer_id = auth.uid());

-- Order items: users can read and insert items for their own orders
create policy "order_items_select_own"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.buyer_id = auth.uid()
    )
  );

create policy "order_items_insert_own"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.buyer_id = auth.uid()
    )
  );
