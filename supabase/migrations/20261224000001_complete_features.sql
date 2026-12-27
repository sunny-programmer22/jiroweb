-- Supplementary migration for Jiroweb full feature set
-- Safe to run on top of 20261224000000_init.sql (idempotent)

-- 1. Optional extended site_config columns (facebook, email, publishing_amount)
alter table public.site_config
  add column if not exists facebook text default 'https://facebook.com/jiroweb',
  add column if not exists email text default 'hello@jiroweb.online',
  add column if not exists publishing_amount integer default 8500;

-- Ensure at least one site_config row exists
insert into public.site_config (id)
select 1
where not exists (select 1 from public.site_config);

-- 2. Security definer helper to avoid RLS recursion on public.profiles
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 3. Auto-create profile row when a new user signs up via Supabase Auth (Email or Google)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1)),
    'client'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. Tighten & complete RLS policies
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles"
  on public.profiles for select
  using (public.is_admin());

drop policy if exists "Admins can insert site config" on public.site_config;
create policy "Admins can insert site config"
  on public.site_config for insert
  with check (public.is_admin());

drop policy if exists "Admins can update site config" on public.site_config;
create policy "Admins can update site config"
  on public.site_config for update
  using (public.is_admin());

drop policy if exists "Clients can view own projects, admins view all" on public.projects;
create policy "Clients can view own projects, admins view all"
  on public.projects for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Clients/Admins can update projects" on public.projects;
create policy "Clients/Admins can update projects"
  on public.projects for update
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Participants can view messages" on public.messages;
create policy "Participants can view messages"
  on public.messages for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "Participants can insert messages" on public.messages;
create policy "Participants can insert messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and (
      public.is_admin()
      or exists (
        select 1 from public.projects p
        where p.id = project_id and p.user_id = auth.uid()
      )
    )
  );

-- 5. Future Android SMS verification log table (Google Messages bKash/Nagad/Rocket)
create table if not exists public.payment_sms_logs (
  id uuid default uuid_generate_v4() primary key,
  provider text not null check (provider in ('bKash', 'Nagad', 'Rocket', 'Unknown')),
  sender text,
  raw_message text not null,
  transaction_id text,
  amount numeric,
  matched_project_id uuid references public.projects(id) on delete set null,
  received_at timestamptz default now()
);

alter table public.payment_sms_logs enable row level security;
drop policy if exists "Admins can manage sms logs" on public.payment_sms_logs;
create policy "Admins can manage sms logs"
  on public.payment_sms_logs for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Storage bucket for project screenshots (optional public bucket)
insert into storage.buckets (id, name, public)
values ('screenshots', 'screenshots', true)
on conflict (id) do nothing;

drop policy if exists "Public can view screenshots" on storage.objects;
create policy "Public can view screenshots"
  on storage.objects for select
  using (bucket_id = 'screenshots');

drop policy if exists "Admins can upload screenshots" on storage.objects;
create policy "Admins can upload screenshots"
  on storage.objects for insert
  with check (bucket_id = 'screenshots' and public.is_admin());

drop policy if exists "Admins can delete screenshots" on storage.objects;
create policy "Admins can delete screenshots"
  on storage.objects for delete
  using (bucket_id = 'screenshots' and public.is_admin());

-- 7. Enable realtime for messages and projects (safe ignore if already added)
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.projects;
exception when duplicate_object then null;
end $$;

-- Note: To promote your account to admin, run:
-- update public.profiles set role = 'admin' where email = 'your-email@example.com';
