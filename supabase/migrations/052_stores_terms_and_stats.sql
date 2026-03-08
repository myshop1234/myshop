-- Store terms (merchant-editable) + RPC for store stats on product page

alter table public.stores
  add column if not exists store_terms text;

comment on column public.stores.store_terms is 'Terms and conditions set by the store/merchant.';

-- RPC: return products_count and disputes_count for a store (for product page)
create or replace function public.get_store_stats(p_store_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_products_count bigint;
  v_disputes_count bigint;
begin
  select count(*) into v_products_count
  from products
  where store_id = p_store_id and is_active = true;

  select count(*) into v_disputes_count
  from disputes d
  join orders o on o.id = d.order_id
  where o.store_id = p_store_id;

  return json_build_object(
    'products_count', coalesce(v_products_count, 0),
    'disputes_count', coalesce(v_disputes_count, 0)
  );
end;
$$;
