-- Add is_active to operators for filtering active operators
alter table public.operators add column if not exists is_active boolean not null default true;
