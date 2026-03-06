-- B19: Merchant fulfillment workflow - fulfillment note and metadata

alter table public.orders
  add column if not exists fulfillment_note text,
  add column if not exists fulfilled_at timestamptz,
  add column if not exists fulfilled_by uuid references public.profiles(id);
