-- Optional: Seed sample customer + card for testing
-- Run after 001_credit_schema.sql (run once)

insert into public.customers (id, name, type, status, hard_limit_iqd, current_balance_iqd)
select '11111111-1111-1111-1111-111111111111', 'Test Customer', 'STANDARD', 'ACTIVE', -1000000, 0
where not exists (select 1 from public.customers where id = '11111111-1111-1111-1111-111111111111');

insert into public.customer_cards (customer_id, brand, last4, is_active)
select '11111111-1111-1111-1111-111111111111', 'VISA', '1234', true
where not exists (
  select 1 from public.customer_cards
  where customer_id = '11111111-1111-1111-1111-111111111111' and brand = 'VISA' and last4 = '1234'
);
