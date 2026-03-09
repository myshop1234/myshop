-- Product reports: users can report a product; admins get notified.

create table public.product_reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);

create index idx_product_reports_product_id on public.product_reports (product_id);
create index idx_product_reports_created_at on public.product_reports (created_at desc);

alter table public.product_reports enable row level security;

-- Only service role / admin can read product_reports (used from API with service role for insert; admin panel can list)
create policy "product_reports_admin_select"
  on public.product_reports for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Authenticated users can insert (report a product); reporter_id set from auth
create policy "product_reports_insert_authenticated"
  on public.product_reports for insert
  to authenticated
  with check (auth.uid() = reporter_id or reporter_id is null);
