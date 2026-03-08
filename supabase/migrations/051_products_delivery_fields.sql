-- Product delivery: automatic yes/no and method (for display opposite image)

alter table public.products
  add column if not exists delivery_automatic boolean,
  add column if not exists delivery_method text;

comment on column public.products.delivery_automatic is 'Whether delivery is automatic (e.g. digital). Null = derive from product_type.';
comment on column public.products.delivery_method is 'Delivery method label (e.g. Shipping, Download). Null = derive from product_type.';
