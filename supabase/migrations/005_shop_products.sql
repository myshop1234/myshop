-- MyShop Store: products (mobiles + accessories)
create table if not exists public.shop_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text,
  description_ar text,
  description_en text,
  category text not null check (category in ('MOBILE', 'ACCESSORY')),
  price_iqd bigint not null default 0,
  image_url text,
  stock int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shop_products_category on public.shop_products (category) where is_active = true;
create index if not exists idx_shop_products_slug on public.shop_products (slug);
