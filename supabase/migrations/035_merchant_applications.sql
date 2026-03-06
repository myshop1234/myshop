-- Merchant applications: users apply to become merchants; admin approves/rejects.
-- Admin can SELECT/UPDATE merchant_applications. Profiles.role updated via RPC on approval.

-- 1) Table merchant_applications
create table if not exists public.merchant_applications (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  note text
);

create index if not exists idx_merchant_applications_created_at
  on public.merchant_applications (created_at desc);

alter table public.merchant_applications enable row level security;

-- 2) User can insert own application; admin can select and update
create policy "merchant_applications_insert_own"
  on public.merchant_applications for insert
  with check (merchant_id = auth.uid());

create policy "merchant_applications_select_admin"
  on public.merchant_applications for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

create policy "merchant_applications_update_admin"
  on public.merchant_applications for update
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  )
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- 3) RPC: admin sets a profile's role (e.g. set to 'merchant' on application approval)
create or replace function public.admin_set_profile_role(p_profile_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
begin
  if v_admin_id is null then
    raise exception 'Unauthorized';
  end if;
  if not exists (select 1 from public.profiles where id = v_admin_id and role = 'admin') then
    raise exception 'Forbidden';
  end if;
  if p_role is null or p_role not in ('user', 'merchant', 'admin') then
    raise exception 'Invalid role';
  end if;
  update public.profiles
  set role = p_role::public.user_role
  where id = p_profile_id;
end;
$$;
