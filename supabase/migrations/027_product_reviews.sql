-- Product Reviews (order_items based, anti-abuse): one review per (order, product), RLS.

create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique(order_id, product_id)
);

create index idx_product_reviews_product_created
  on public.product_reviews (product_id, created_at desc);

alter table public.product_reviews enable row level security;

-- INSERT: buyer, completed non-refunded order within 7 days, order contains product, no open dispute
create policy "product_reviews_insert_buyer_eligible"
  on public.product_reviews for insert
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.buyer_id = auth.uid()
        and o.status = 'completed'
        and o.payment_status <> 'refunded'
        and o.created_at >= now() - interval '7 days'
    )
    and exists (
      select 1 from public.order_items oi
      where oi.order_id = product_reviews.order_id
        and oi.product_id = product_reviews.product_id
    )
    and not exists (
      select 1 from public.disputes d
      where d.order_id = product_reviews.order_id
        and d.status in ('open', 'investigating')
    )
  );

-- SELECT: buyer sees own reviews
create policy "product_reviews_select_buyer"
  on public.product_reviews for select
  using (buyer_id = auth.uid());

-- SELECT: admin sees all
create policy "product_reviews_select_admin"
  on public.product_reviews for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
