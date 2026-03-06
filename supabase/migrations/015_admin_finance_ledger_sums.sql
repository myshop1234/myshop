-- Admin finance: SUM aggregations for platform and merchant balances.
-- Called by GET /api/admin/finance after admin check.

create or replace function public.get_admin_finance_ledger_sums()
returns table (
  platform_available numeric,
  platform_pending numeric,
  merchant_total_available numeric,
  merchant_total_pending numeric
)
language sql
security definer
set search_path = public
stable
as $$
  select
    coalesce(
      (select sum(lab.available_balance)
       from ledger_account_balances lab
       join ledger_accounts la on la.id = lab.account_id
       where la.account_type = 'platform'),
      0
    ),
    coalesce(
      (select sum(lab.pending_balance)
       from ledger_account_balances lab
       join ledger_accounts la on la.id = lab.account_id
       where la.account_type = 'platform'),
      0
    ),
    coalesce(
      (select sum(lab.available_balance)
       from ledger_account_balances lab
       join ledger_accounts la on la.id = lab.account_id
       where la.account_type = 'merchant'),
      0
    ),
    coalesce(
      (select sum(lab.pending_balance)
       from ledger_account_balances lab
       join ledger_accounts la on la.id = lab.account_id
       where la.account_type = 'merchant'),
      0
    );
$$;
