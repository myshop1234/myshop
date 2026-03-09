-- User favorites (wishlist): which products the user has saved.

create table public.user_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create index idx_user_favorites_user_id on public.user_favorites (user_id);

alter table public.user_favorites enable row level security;

-- Users can only see and manage their own favorites
create policy "user_favorites_select_own"
  on public.user_favorites for select
  using (auth.uid() = user_id);

create policy "user_favorites_insert_own"
  on public.user_favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "user_favorites_delete_own"
  on public.user_favorites for delete
  using (auth.uid() = user_id);
