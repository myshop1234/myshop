-- B22: Email outbox (queue only; no sending).

create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index idx_email_outbox_status_created_at
  on public.email_outbox (status, created_at desc);

alter table public.email_outbox enable row level security;

-- Admin can select all; no policy for users (internal queue, not readable by recipients).
create policy "email_outbox_select_admin"
  on public.email_outbox for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
