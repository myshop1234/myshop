-- Store logo: column + storage bucket (merchant upload only, public read)

alter table public.stores
  add column if not exists logo_url text,
  add column if not exists logo_path text;

comment on column public.stores.logo_url is 'Public URL of store logo image (from store-logos bucket)';
comment on column public.stores.logo_path is 'Storage path for store logo (for delete/overwrite)';

-- Bucket: store-logos (public read)
-- Path: store-logos/{store_id}/logo.{ext}
insert into storage.buckets (id, name, public)
values ('store-logos', 'store-logos', true)
on conflict (id) do update set public = true;

-- Public read
drop policy if exists "store-logos public read" on storage.objects;
create policy "store-logos public read"
  on storage.objects for select
  using (bucket_id = 'store-logos');

-- Upload/update/delete: only store owner for path {store_id}/...
drop policy if exists "store-logos store owner write" on storage.objects;
create policy "store-logos store owner write"
  on storage.objects for all
  using (bucket_id = 'store-logos' and (storage.foldername(name))[1] in (
    select id::text from public.stores where owner_id = auth.uid()
  ))
  with check (bucket_id = 'store-logos' and (storage.foldername(name))[1] in (
    select id::text from public.stores where owner_id = auth.uid()
  ));
