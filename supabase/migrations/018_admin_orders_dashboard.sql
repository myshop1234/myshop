-- Admin: read all orders for dashboard; RPC for today stats.

create policy "orders_select_admin"
  on public.orders for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- Today stats (UTC day start to now): count and sum
create or replace function public.get_admin_orders_today_stats(p_today_start timestamptz)
returns table (orders_count bigint, gross_sales numeric)
language sql
security definer
set search_path = public
stable
as $$
  select
    count(*)::bigint,
    coalesce(sum(total_amount), 0)::numeric
  from public.orders
  where created_at >= p_today_start;
$$;
