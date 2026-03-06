-- Seed 3 test products for development (marketplace public.products).
-- Uses one approved store; if none exists, creates a test store for the first merchant/admin profile.

do $$
declare
  v_store_id uuid;
  v_owner_id uuid;
begin
  select id into v_store_id from public.stores where status = 'approved' limit 1;

  if v_store_id is null then
    select id into v_owner_id from public.profiles where role in ('merchant', 'admin') limit 1;
    if v_owner_id is not null then
      insert into public.stores (owner_id, name, slug, description, status)
      values (v_owner_id, 'Test Store', 'test-store-dev', 'Development store', 'approved')
      returning id into v_store_id;
    end if;
  end if;

  if v_store_id is not null then
    insert into public.products (store_id, name, description, price, currency, is_active)
    values
      (v_store_id, 'iphone 14', 'Short description', 10, 'USD', true),
      (v_store_id, 'Test Product 2', 'Short description', 20, 'USD', true),
      (v_store_id, 'Test Product 3', 'Short description', 30, 'USD', true);
  end if;
end $$;

-- Return inserted product ids (for reference when running migration)
select id, name, price from public.products
where name in ('iphone 14', 'Test Product 2', 'Test Product 3')
order by name;
