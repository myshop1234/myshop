-- Ensure at most one active cart per buyer (prevents duplication under race).
create unique index if not exists carts_one_active_per_buyer
  on public.carts (buyer_id)
  where status = 'active';
