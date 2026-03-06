-- Admin: list and approve payout requests

-- Admins can select all payout_requests (for list page)
create policy "payout_requests_select_admin"
  on public.payout_requests for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- RPC: approve a pending payout (checks balance, then sets status = 'approved')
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

  update payout_requests set status = 'approved' where id = payout_id;
end;
$$;
