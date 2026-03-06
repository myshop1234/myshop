-- B21: In-app Notifications Center

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  link text
);

create index idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

create index idx_notifications_user_read_created
  on public.notifications (user_id, is_read, created_at desc);

alter table public.notifications enable row level security;

-- User can select and update own notifications only
create policy "notifications_select_own"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "notifications_update_own"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Admin can select all (for support; optional)
create policy "notifications_select_admin"
  on public.notifications for select
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
