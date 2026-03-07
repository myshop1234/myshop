-- Bucket: product-images (public read)
-- Path: products/{store_id}/{product_id}/{uuid}.{ext}
-- Size/mime validation is done in the API (max 2MB, jpg/png/webp).
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

-- Public read for product-images
drop policy if exists "product-images public read" on storage.objects;
create policy "product-images public read"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Upload/update/delete: only store owners for their store prefix products/{store_id}/...
drop policy if exists "product-images store owner write" on storage.objects;
create policy "product-images store owner write"
  on storage.objects for all
  using (bucket_id = 'product-images' and (
    (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] in (
      select id::text from public.stores where owner_id = auth.uid()
    )
  ))
  with check (bucket_id = 'product-images' and (
    (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] in (
      select id::text from public.stores where owner_id = auth.uid()
    )
  ));
