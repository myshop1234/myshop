-- Verification + Prohibited Policy MVP

-- 1) Add columns to stores
alter table public.stores
  add column if not exists is_verified boolean not null default false,
  add column if not exists verification_status text not null default 'none'
    check (verification_status in ('none','pending','approved','rejected')),
  add column if not exists verification_requested_at timestamptz,
  add column if not exists verification_reviewed_at timestamptz,
  add column if not exists verification_reviewed_by uuid references public.profiles(id);

-- 2) Table prohibited_keywords
create table if not exists public.prohibited_keywords (
  id uuid primary key default gen_random_uuid(),
  keyword text not null unique,
  created_at timestamptz not null default now()
);

-- 3) RLS prohibited_keywords: admin full, public read
alter table public.prohibited_keywords enable row level security;

create policy "prohibited_keywords_select_public"
  on public.prohibited_keywords for select
  using (true);

create policy "prohibited_keywords_all_admin"
  on public.prohibited_keywords for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- 4) Store owner can only set verification_status to 'pending' (trigger)
create or replace function public.stores_verification_owner_guard()
returns trigger language plpgsql as $$
declare
  v_role text;
begin
  if new.owner_id <> auth.uid() then
    return new;
  end if;
  select role into v_role from public.profiles where id = auth.uid();
  if v_role = 'admin' then
    return new;
  end if;
  if new.is_verified is distinct from old.is_verified then
    raise exception 'Store owner cannot change is_verified';
  end if;
  if new.verification_reviewed_at is distinct from old.verification_reviewed_at then
    raise exception 'Store owner cannot change verification_reviewed_at';
  end if;
  if new.verification_reviewed_by is distinct from old.verification_reviewed_by then
    raise exception 'Store owner cannot change verification_reviewed_by';
  end if;
  if new.verification_status is distinct from old.verification_status
     and new.verification_status <> 'pending' then
    raise exception 'Store owner can only set verification_status to pending';
  end if;
  return new;
end;
$$;

drop trigger if exists stores_verification_owner_guard_trigger on public.stores;
create trigger stores_verification_owner_guard_trigger
  before update on public.stores
  for each row
  execute function public.stores_verification_owner_guard();

-- 5) Admin can select and update stores (for verification review)
create policy "stores_select_admin"
  on public.stores for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

create policy "stores_update_admin"
  on public.stores for update
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Index for pending verification list
create index if not exists idx_stores_verification_status
  on public.stores (verification_status, verification_requested_at desc nulls last)
  where verification_status = 'pending';
