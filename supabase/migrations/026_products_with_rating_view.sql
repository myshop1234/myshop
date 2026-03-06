create or replace view public.products_with_rating as
select
  p.id,
  p.store_id,
  p.name,
  p.description,
  p.price,
  p.currency,
  p.is_active,
  p.created_at,
  coalesce(avg(r.rating), 0) as avg_rating,
  count(r.id) as reviews_count
from public.products p
left join public.store_reviews r on r.store_id = p.store_id
group by p.id;
