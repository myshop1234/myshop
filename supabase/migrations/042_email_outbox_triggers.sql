-- B22: Extend notification triggers to also insert into email_outbox when user has email (auth.users).

-- 1) Merchant application approved/rejected
create or replace function public.notify_merchant_application_reviewed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_body text;
  v_email text;
begin
  if old.status is distinct from new.status
     and new.status in ('approved', 'rejected')
     and new.user_id is not null
  then
    v_title := case when new.status = 'approved' then 'Application approved' else 'Application rejected' end;
    v_body := case when new.status = 'approved'
      then 'Your merchant application has been approved.'
      else 'Your merchant application was rejected.' || case when new.admin_note is not null and trim(new.admin_note) <> '' then ' Note: ' || new.admin_note else '' end
    end;
    insert into public.notifications (user_id, type, title, body, link)
    values (new.user_id, 'merchant_application_reviewed', v_title, v_body, '/merchant/onboarding');

    select email into v_email from auth.users where id = new.user_id limit 1;
    if v_email is not null and trim(v_email) <> '' then
      insert into public.email_outbox (user_id, to_email, subject, body, status)
      values (new.user_id, trim(v_email), v_title, v_body, 'pending');
    end if;
  end if;
  return new;
end;
$$;

-- 2) Store approved/rejected
create or replace function public.notify_store_reviewed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
  v_body text;
  v_email text;
begin
  if old.status is distinct from new.status
     and new.status in ('approved', 'rejected')
     and new.owner_id is not null
  then
    v_title := case when new.status = 'approved' then 'Store approved' else 'Store rejected' end;
    v_body := case when new.status = 'approved'
      then 'Your store has been approved.'
      else 'Your store was rejected.' || case when new.admin_note is not null and trim(new.admin_note) <> '' then ' Note: ' || new.admin_note else '' end
    end;
    insert into public.notifications (user_id, type, title, body, link)
    values (new.owner_id, 'store_reviewed', v_title, v_body, '/merchant/store');

    select email into v_email from auth.users where id = new.owner_id limit 1;
    if v_email is not null and trim(v_email) <> '' then
      insert into public.email_outbox (user_id, to_email, subject, body, status)
      values (new.owner_id, trim(v_email), v_title, v_body, 'pending');
    end if;
  end if;
  return new;
end;
$$;

-- 3) Order completed
create or replace function public.notify_order_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  if old.status is distinct from new.status and new.status = 'completed' and new.buyer_id is not null then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.buyer_id, 'order_completed', 'Order completed', 'Your order has been fulfilled.', '/orders/' || new.id::text);

    select email into v_email from auth.users where id = new.buyer_id limit 1;
    if v_email is not null and trim(v_email) <> '' then
      insert into public.email_outbox (user_id, to_email, subject, body, status)
      values (new.buyer_id, trim(v_email), 'Order completed', 'Your order has been fulfilled.', 'pending');
    end if;
  end if;
  return new;
end;
$$;

-- 4) Refund (payment_status -> refunded)
create or replace function public.notify_order_refunded()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  if old.payment_status is distinct from new.payment_status
     and new.payment_status = 'refunded'
     and new.buyer_id is not null
  then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.buyer_id, 'order_refunded', 'Order refunded', 'Your order has been refunded.', '/orders/' || new.id::text);

    select email into v_email from auth.users where id = new.buyer_id limit 1;
    if v_email is not null and trim(v_email) <> '' then
      insert into public.email_outbox (user_id, to_email, subject, body, status)
      values (new.buyer_id, trim(v_email), 'Order refunded', 'Your order has been refunded.', 'pending');
    end if;
  end if;
  return new;
end;
$$;
