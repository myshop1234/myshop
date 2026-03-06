-- Merchant orders: store owners can select and update status only (not payment_status).

-- 1) Store owners can SELECT orders for their stores
create policy "orders_select_store_owner"
  on public.orders for select
  using (
    exists (
      select 1 from public.stores s
      where s.id = orders.store_id and s.owner_id = auth.uid()
    )
  );

-- 2) Store owners can UPDATE only status, and only to processing/completed/cancelled
create policy "orders_update_store_owner"
  on public.orders for update
  using (
    exists (
      select 1 from public.stores s
      where s.id = orders.store_id and s.owner_id = auth.uid()
    )
  )
  with check (
    status in ('processing', 'completed', 'cancelled')
  );

-- 3) Only admin can change payment_status (trigger blocks non-admin)
create or replace function public.orders_only_admin_change_payment_status()
returns trigger
language plpgsql
as $$
begin
  if old.payment_status is distinct from new.payment_status then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    ) then
      raise exception 'Only admin can change payment_status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_only_admin_change_payment_status_trigger on public.orders;

create trigger orders_only_admin_change_payment_status_trigger
  before update on public.orders
  for each row
  when (old.payment_status is distinct from new.payment_status)
  execute function public.orders_only_admin_change_payment_status();
