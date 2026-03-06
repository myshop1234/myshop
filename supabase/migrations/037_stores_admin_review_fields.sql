-- B17: Admin rejection notes for stores
-- Add admin_note, reviewed_at, reviewed_by to stores (if not exists)

alter table public.stores
  add column if not exists admin_note text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.profiles(id);
