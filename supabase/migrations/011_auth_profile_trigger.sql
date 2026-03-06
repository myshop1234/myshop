-- Create a profile row when a new user signs up (auth.users insert).
-- Required so carts, orders, etc. can reference profiles(id) = auth.uid().

-- Allow users to insert their own profile (for existing users created before this trigger).
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Trigger on auth.users (Supabase exposes this schema)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
