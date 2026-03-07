-- Product images: image_url (public URL) and image_path (storage path for delete)
alter table public.products
  add column if not exists image_url text,
  add column if not exists image_path text;

-- Views must include image_url for shop/merchant queries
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
  p.stock,
  p.is_unlimited,
  p.product_type,
  p.image_url,
  coalesce(avg(r.rating), 0) as avg_rating,
  count(r.id) as reviews_count
from public.products p
left join public.store_reviews r on r.store_id = p.store_id
group by p.id;

create or replace view public.products_with_score as
select
  p.id,
  p.store_id,
  p.name,
  p.description,
  p.price,
  p.currency,
  p.is_active,
  p.created_at,
  p.stock,
  p.is_unlimited,
  p.product_type,
  p.image_url,
  s.is_verified,
  coalesce(avg(r.rating), 0) as avg_rating,
  count(r.id) as reviews_count,
  (
    (coalesce(avg(r.rating),0) * 0.6)
    + (ln(count(r.id)+1) * 0.2)
    + (case when s.is_verified then 0.1 else 0 end)
    + (case when p.created_at > now() - interval '7 days' then 0.1 else 0 end)
  ) as ranking_score
from public.products p
join public.stores s on s.id = p.store_id
left join public.store_reviews r on r.store_id = p.store_id
group by p.id, s.is_verified;
