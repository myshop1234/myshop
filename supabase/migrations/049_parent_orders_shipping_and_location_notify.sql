-- Shipping location on parent_orders + notify merchant & admin when order is paid.

-- 1) Add shipping columns to parent_orders
alter table public.parent_orders
  add column if not exists shipping_address text,
  add column if not exists shipping_lat numeric,
  add column if not exists shipping_lng numeric;

-- 2) When parent order becomes paid, notify each store owner (merchant) and all admins with delivery location
create or replace function public.notify_merchant_and_admin_order_paid_with_location()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_addr text;
  v_lat numeric;
  v_lng numeric;
  v_body text;
  v_link text;
  v_order_link text;
  v_owner_id uuid;
  v_admin_id uuid;
begin
  if old.status is distinct from new.status and new.status = 'paid' then
    v_addr := nullif(trim(new.shipping_address), '');
    v_lat := new.shipping_lat;
    v_lng := new.shipping_lng;
    v_order_link := '/admin/orders?q=' || new.id::text;

    if v_addr is not null or (v_lat is not null and v_lng is not null) then
      v_body := 'طلب مدفوع. ';
      if v_addr is not null then
        v_body := v_body || 'عنوان التوصيل: ' || v_addr || '. ';
      end if;
      if v_lat is not null and v_lng is not null then
        v_link := 'https://www.openstreetmap.org/?mlat=' || v_lat::text || '&mlon=' || v_lng::text;
        v_body := v_body || 'الموقع: ' || v_link;
      else
        v_link := v_order_link;
      end if;

      if v_link is null then
        v_link := v_order_link;
      end if;

      -- Notify each merchant (store owner) that has an order in this parent
      for v_owner_id in
        select distinct s.owner_id
        from orders o
        join stores s on s.id = o.store_id
        where o.parent_order_id = new.id
      loop
        insert into public.notifications (user_id, type, title, body, link)
        values (
          v_owner_id,
          'order_paid_delivery_location',
          'طلب مدفوع — موقع التوصيل',
          v_body,
          v_link
        );
      end loop;

      -- Notify all admins
      for v_admin_id in
        select id from profiles where role = 'admin'
      loop
        insert into public.notifications (user_id, type, title, body, link)
        values (
          v_admin_id,
          'order_paid_delivery_location',
          'طلب مدفوع — موقع التوصيل',
          v_body,
          coalesce(v_link, v_order_link)
        );
      end loop;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists notify_merchant_admin_order_paid_location_trigger on public.parent_orders;
create trigger notify_merchant_admin_order_paid_location_trigger
  after update on public.parent_orders
  for each row
  execute function public.notify_merchant_and_admin_order_paid_with_location();
