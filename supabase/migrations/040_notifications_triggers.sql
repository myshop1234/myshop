-- B21: Create notifications on merchant_application, store, order events.
-- Uses SECURITY DEFINER so insert runs as function owner (bypasses RLS).

-- 1) Merchant application approved/rejected (recipient = user_id in current schema)
create or replace function public.notify_merchant_application_reviewed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status
     and new.status in ('approved', 'rejected')
     and new.user_id is not null
  then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      new.user_id,
      'merchant_application_reviewed',
      case when new.status = 'approved' then 'Application approved' else 'Application rejected' end,
      case when new.status = 'approved'
        then 'Your merchant application has been approved.'
        else 'Your merchant application was rejected.' || case when new.admin_note is not null and trim(new.admin_note) <> '' then ' Note: ' || new.admin_note else '' end
      end,
      '/merchant/onboarding'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists notify_merchant_application_reviewed_trigger on public.merchant_applications;
create trigger notify_merchant_application_reviewed_trigger
  after update on public.merchant_applications
  for each row
  execute function public.notify_merchant_application_reviewed();

-- 2) Store approved/rejected
create or replace function public.notify_store_reviewed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status
     and new.status in ('approved', 'rejected')
     and new.owner_id is not null
  then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      new.owner_id,
      'store_reviewed',
      case when new.status = 'approved' then 'Store approved' else 'Store rejected' end,
      case when new.status = 'approved'
        then 'Your store has been approved.'
        else 'Your store was rejected.' || case when new.admin_note is not null and trim(new.admin_note) <> '' then ' Note: ' || new.admin_note else '' end
      end,
      '/merchant/store'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists notify_store_reviewed_trigger on public.stores;
create trigger notify_store_reviewed_trigger
  after update on public.stores
  for each row
  execute function public.notify_store_reviewed();

-- 3) Order completed
create or replace function public.notify_order_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status and new.status = 'completed' and new.buyer_id is not null then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      new.buyer_id,
      'order_completed',
      'Order completed',
      'Your order has been fulfilled.',
      '/orders/' || new.id::text
    );
  end if;
  return new;
end;
$$;

drop trigger if exists notify_order_completed_trigger on public.orders;
create trigger notify_order_completed_trigger
  after update on public.orders
  for each row
  execute function public.notify_order_completed();

-- 4) Refund (payment_status -> refunded)
create or replace function public.notify_order_refunded()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.payment_status is distinct from new.payment_status
     and new.payment_status = 'refunded'
     and new.buyer_id is not null
  then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      new.buyer_id,
      'order_refunded',
      'Order refunded',
      'Your order has been refunded.',
      '/orders/' || new.id::text
    );
  end if;
  return new;
end;
$$;

drop trigger if exists notify_order_refunded_trigger on public.orders;
create trigger notify_order_refunded_trigger
  after update on public.orders
  for each row
  when (old.payment_status is distinct from new.payment_status)
  execute function public.notify_order_refunded();
