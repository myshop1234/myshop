-- قواعد الشراء: حد أقصى 3 صور لكل منتج (كل صورة حتى 2MB في الـ API)

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text,
  image_path text,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create index idx_product_images_product_id on public.product_images (product_id);

-- Migrate existing single image from products to product_images
insert into public.product_images (product_id, image_url, image_path, position)
select id, image_url, image_path, 0
from public.products
where image_url is not null and image_path is not null
;

-- RLS: store owners can manage images for their products
alter table public.product_images enable row level security;

create policy "product_images_select_store_owner"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      join public.stores s on s.id = p.store_id and s.owner_id = auth.uid()
      where p.id = product_id
    )
  );

create policy "product_images_insert_store_owner"
  on public.product_images for insert
  to authenticated
  with check (
    exists (
      select 1 from public.products p
      join public.stores s on s.id = p.store_id and s.owner_id = auth.uid()
      where p.id = product_id
    )
  );

create policy "product_images_delete_store_owner"
  on public.product_images for delete
  using (
    exists (
      select 1 from public.products p
      join public.stores s on s.id = p.store_id and s.owner_id = auth.uid()
      where p.id = product_id
    )
  );

-- Public can read for shop (product page can show all images)
create policy "product_images_select_public"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active = true
    )
  );
