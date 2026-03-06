-- Carts and cart_items for marketplace (buyer_id = auth user / profiles).
-- Depends on 007_marketplace_core (profiles, products).

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'converted', 'abandoned')),
  created_at timestamptz not null default now()
);

create index idx_carts_buyer_status on public.carts (buyer_id, status);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique(cart_id, product_id)
);

create index idx_cart_items_cart_id on public.cart_items (cart_id);

alter table public.carts enable row level security;
alter table public.cart_items enable row level security;

create policy "carts_all_own"
  on public.carts for all
  using (buyer_id = auth.uid())
  with check (buyer_id = auth.uid());

create policy "cart_items_all_own_cart"
  on public.cart_items for all
  using (
    exists (select 1 from public.carts c where c.id = cart_items.cart_id and c.buyer_id = auth.uid())
  )
  with check (
    exists (select 1 from public.carts c where c.id = cart_items.cart_id and c.buyer_id = auth.uid())
  );
