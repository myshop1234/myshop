-- Store Reviews (order-based): one review per order, buyer-only insert, RLS.

-- 1) Table store_reviews
create table public.store_reviews (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique(order_id)
);

create index idx_store_reviews_store_created
  on public.store_reviews (store_id, created_at desc);

-- 2) RLS
alter table public.store_reviews enable row level security;

-- INSERT: buyer_id = auth.uid() and order exists, belongs to buyer, and is completed
create policy "store_reviews_insert_buyer_completed_order"
  on public.store_reviews for insert
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.buyer_id = auth.uid()
        and o.status = 'completed'
    )
  );

-- SELECT: buyer sees own reviews
create policy "store_reviews_select_buyer"
  on public.store_reviews for select
  using (buyer_id = auth.uid());

-- SELECT: admin sees all
create policy "store_reviews_select_admin"
  on public.store_reviews for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
