-- Add requested_at to payout_requests (same as created_at for existing rows).

alter table public.payout_requests
  add column if not exists requested_at timestamptz not null default now();

update public.payout_requests set requested_at = created_at;

create index if not exists idx_payout_requests_requested_at on public.payout_requests (requested_at desc);
