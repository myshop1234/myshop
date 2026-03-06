-- Align ledger_entries.status with DB constraint (PENDING, CAPTURED, FAILED, REVERSED)
-- Normalise old values: completed/COMPLETED -> CAPTURED; others to UPPERCASE
update public.ledger_entries set status = 'CAPTURED' where lower(status) = 'completed';
update public.ledger_entries set status = upper(status) where lower(status) in ('pending', 'failed', 'reversed', 'captured');
alter table public.ledger_entries drop constraint if exists ledger_entries_status_check;
alter table public.ledger_entries add constraint ledger_entries_status_check
  check (status in ('PENDING', 'CAPTURED', 'FAILED', 'REVERSED'));
