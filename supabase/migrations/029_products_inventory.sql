-- Inventory architecture: digital vs physical, stock, unlimited flag.

-- 1) Add columns to products
alter table public.products
  add column if not exists product_type text not null default 'digital'
    check (product_type in ('digital', 'physical'));

alter table public.products
  add column if not exists stock integer;

alter table public.products
  add column if not exists is_unlimited boolean not null default true;

-- 2) Cross-column check constraints
-- If product_type = 'physical' then is_unlimited must be false
alter table public.products
  add constraint products_physical_implies_not_unlimited
  check (product_type <> 'physical' or is_unlimited = false);

-- If is_unlimited = true then stock must be null
alter table public.products
  add constraint products_unlimited_implies_stock_null
  check (is_unlimited = false or stock is null);

-- 3) Index for filtering by type and availability
create index if not exists idx_products_product_type_is_unlimited_stock
  on public.products (product_type, is_unlimited, stock);
