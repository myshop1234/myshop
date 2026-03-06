-- Add reviewed_at and reviewed_by to payout_requests; update approve RPC; add reject RPC.

alter table public.payout_requests
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.profiles(id);

-- Approve: set status and review fields (keeps balance check)
create or replace function public.approve_payout_request(payout_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  avail numeric;
begin
  select id, merchant_id, amount into rec
  from payout_requests
  where id = payout_id and status = 'pending';
  if not found then
    raise exception 'Payout not found or already processed';
  end if;

  select lab.available_balance into avail
  from ledger_account_balances lab
  join ledger_accounts la on la.id = lab.account_id
  where la.owner_id = rec.merchant_id and la.account_type = 'merchant'
  limit 1;

  if avail is null or rec.amount > avail then
    raise exception 'Insufficient available balance';
  end if;

  update payout_requests
  set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid()
  where id = payout_id;
end;
$$;

-- Reject: set status and review fields (no balance check)
create or replace function public.reject_payout_request(payout_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  update payout_requests
  set status = 'rejected', reviewed_at = now(), reviewed_by = auth.uid()
  where id = payout_id and status = 'pending';
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'Payout not found or already processed';
  end if;
end;
$$;
