-- Auto-create store when merchant_application is approved (submitted -> approved).
-- Assumes merchant_applications has: user_id, store_name, store_slug, store_description, status.
-- Users need to select own application and insert own; policies added if not exist.

-- 1) Trigger: on status change to approved, insert store (ON CONFLICT DO NOTHING)
create or replace function public.merchant_application_approved_create_store()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status = 'submitted' and new.status = 'approved' then
    insert into public.stores (owner_id, name, slug, description, status)
    values (
      new.user_id,
      coalesce(new.store_name, 'Store'),
      new.store_slug,
      new.store_description,
      'pending'
    )
    on conflict (slug) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists merchant_application_approved_create_store_trigger on public.merchant_applications;
create trigger merchant_application_approved_create_store_trigger
  after update of status on public.merchant_applications
  for each row
  execute function public.merchant_application_approved_create_store();

-- 2) Allow user to select own application(s) for GET /api/merchant/application
create policy "merchant_applications_select_own"
  on public.merchant_applications for select
  using (user_id = auth.uid());

-- 3) Allow user to insert own application (user_id = auth.uid())
-- Drop legacy insert_own if it used merchant_id; create with user_id.
drop policy if exists "merchant_applications_insert_own" on public.merchant_applications;
create policy "merchant_applications_insert_own_user"
  on public.merchant_applications for insert
  with check (user_id = auth.uid());
